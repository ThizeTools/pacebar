//! One-time fix for installs that came from OpenUsage.
//!
//! The updater swaps the bundle's contents in place, so an OpenUsage install keeps the
//! `OpenUsage.app` folder name after updating to Pacebar. The old `OpenUsage` login item
//! also stays, so the app starts twice at login (once per launch agent).
//!
//! On start (macOS, release bundle only): drop the old login item, then rename the bundle
//! to `<productName>.app`, or trash this copy if that bundle already exists, and reopen it.

use std::path::{Path, PathBuf};

const LEGACY_LAUNCH_AGENT: &str = "OpenUsage";

#[derive(Debug, PartialEq)]
enum Action {
    /// Bundle already has the right name.
    Keep,
    /// Rename this bundle to the target path.
    Rename(PathBuf),
    /// The target bundle already exists (two copies): trash this one, open the target.
    TrashSelf(PathBuf),
}

/// `/X/Foo.app/Contents/MacOS/foo` -> `/X/Foo.app`.
fn bundle_of(exe: &Path) -> Option<PathBuf> {
    let bundle = exe.parent()?.parent()?.parent()?;
    (bundle.extension()? == "app").then(|| bundle.to_path_buf())
}

fn plan(bundle: &Path, product_name: &str, target_exists: bool) -> Action {
    let wanted = format!("{product_name}.app");
    if bundle.file_name().is_some_and(|name| name == wanted.as_str()) {
        return Action::Keep;
    }
    let Some(parent) = bundle.parent() else {
        return Action::Keep;
    };
    let target = parent.join(wanted);
    if target_exists {
        Action::TrashSelf(target)
    } else {
        Action::Rename(target)
    }
}

fn launch_agent(label: &str) -> Option<PathBuf> {
    Some(dirs::home_dir()?.join("Library/LaunchAgents").join(format!("{label}.plist")))
}

fn remove_launch_agent(label: &str) {
    let Some(path) = launch_agent(label) else { return };
    if path.exists() {
        match std::fs::remove_file(&path) {
            Ok(()) => log::info!("removed login item {}", path.display()),
            Err(e) => log::error!("failed to remove login item {}: {e}", path.display()),
        }
    }
}

/// Moves `path` into `~/.Trash`, with a unique name if one is already there.
fn trash(path: &Path) -> std::io::Result<()> {
    let trash_dir = dirs::home_dir()
        .ok_or_else(|| std::io::Error::other("no home dir"))?
        .join(".Trash");
    let name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
    let mut dest = trash_dir.join(&name);
    let mut n = 1;
    while dest.exists() {
        dest = trash_dir.join(format!("{name} {n}"));
        n += 1;
    }
    std::fs::rename(path, dest)
}

/// Opens `bundle` once this process has exited, then exits.
fn reopen_and_exit(bundle: &Path) -> ! {
    let script = "while kill -0 \"$0\" 2>/dev/null; do sleep 0.2; done; open \"$1\"";
    let spawned = std::process::Command::new("/bin/sh")
        .arg("-c")
        .arg(script)
        .arg(std::process::id().to_string())
        .arg(bundle)
        .spawn();
    if let Err(e) = spawned {
        log::error!("failed to reopen {}: {e}", bundle.display());
    }
    std::process::exit(0);
}

pub fn run(product_name: &str) {
    if cfg!(debug_assertions) {
        return;
    }
    remove_launch_agent(LEGACY_LAUNCH_AGENT);

    let Some(bundle) = std::env::current_exe().ok().as_deref().and_then(bundle_of) else {
        return;
    };
    let target_exists = bundle
        .parent()
        .is_some_and(|parent| parent.join(format!("{product_name}.app")).exists());

    match plan(&bundle, product_name, target_exists) {
        Action::Keep => {}
        Action::Rename(target) => {
            // A login item made before the rename points at the old path: drop it, the
            // reopened app adds it back from the start-on-login setting.
            if let Err(e) = std::fs::rename(&bundle, &target) {
                // Read-only volume (DMG) or no permission: keep running from where we are.
                log::warn!("could not rename {} to {}: {e}", bundle.display(), target.display());
                return;
            }
            remove_launch_agent(product_name);
            reopen_and_exit(&target);
        }
        Action::TrashSelf(target) => {
            if let Err(e) = trash(&bundle) {
                log::warn!("could not trash duplicate {}: {e}", bundle.display());
                return;
            }
            remove_launch_agent(product_name);
            reopen_and_exit(&target);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bundle_of_finds_app_folder() {
        let exe = Path::new("/Applications/OpenUsage.app/Contents/MacOS/openusage");
        assert_eq!(bundle_of(exe), Some(PathBuf::from("/Applications/OpenUsage.app")));
        assert_eq!(bundle_of(Path::new("/repo/target/release/openusage")), None);
    }

    #[test]
    fn keeps_bundle_with_product_name() {
        let bundle = Path::new("/Applications/Pacebar.app");
        assert_eq!(plan(bundle, "Pacebar", true), Action::Keep);
    }

    #[test]
    fn renames_old_bundle_after_update() {
        let bundle = Path::new("/Applications/OpenUsage.app");
        assert_eq!(
            plan(bundle, "Pacebar", false),
            Action::Rename(PathBuf::from("/Applications/Pacebar.app"))
        );
    }

    #[test]
    fn trashes_old_bundle_when_new_one_is_installed() {
        let bundle = Path::new("/Applications/OpenUsage.app");
        assert_eq!(
            plan(bundle, "Pacebar", true),
            Action::TrashSelf(PathBuf::from("/Applications/Pacebar.app"))
        );
    }
}
