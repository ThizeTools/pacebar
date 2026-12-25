//! Match ChatGPT Desktop profiles by user AND workspace. The app owns its sign-in.
//! Never transfer OAuth tokens between Pacebar and the desktop app.
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::process::Command;

fn identity(credentials: &Value) -> Option<String> {
    let token = credentials.get("access_token")?.as_str()?;
    let bytes = URL_SAFE_NO_PAD.decode(token.split('.').nth(1)?).ok()?;
    let claims: Value = serde_json::from_slice(&bytes).ok()?;
    let auth = claims.get("https://api.openai.com/auth")?;
    let workspace = auth.get("chatgpt_account_id")?.as_str()?;
    let user = auth
        .get("chatgpt_user_id")
        .or_else(|| auth.get("user_id"))?
        .as_str()?;
    if workspace.is_empty() || user.is_empty() {
        return None;
    }
    Some(format!("{workspace}:{user}"))
}

pub(crate) fn account_identity(id: &str) -> Result<String, String> {
    let creds = crate::accounts::codex_credentials(id)?;
    identity(&creds).ok_or_else(|| "Cannot identify this ChatGPT user and workspace".into())
}

fn main_home() -> Result<PathBuf, String> {
    dirs::home_dir()
        .map(|p| p.join(".codex"))
        .ok_or_else(|| "Cannot find home folder".into())
}

fn profiles_root() -> Result<PathBuf, String> {
    let base = if cfg!(windows) {
        dirs::home_dir()
    } else {
        dirs::data_dir()
    };
    base.map(|p| p.join("ChatGPT-Contas"))
        .ok_or_else(|| "Cannot find profile folder".into())
}

fn signed_in(home: &Path) -> Result<Option<String>, String> {
    let bytes = match std::fs::read(home.join("auth.json")) {
        Ok(bytes) => bytes,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(format!("Cannot read ChatGPT profile: {e}")),
    };
    let auth: Value = serde_json::from_slice(&bytes).map_err(|_| "Invalid ChatGPT profile")?;
    Ok(auth.get("tokens").and_then(identity))
}

#[cfg(target_os = "macos")]
pub(crate) fn process_identity(profile: Option<&Path>) -> Option<String> {
    let home = match profile {
        None => main_home().ok()?,
        Some(dir) => {
            let parent = dir.parent()?;
            if parent.parent()? != profiles_root().ok()? || dir.file_name()? != "profile" {
                return None;
            }
            parent.join("home")
        }
    };
    signed_in(&home).ok().flatten()
}

// None means the regular app. Never reuse a different account's unsigned profile.
fn select_profile(
    root: &Path,
    main: &Path,
    id: &str,
    wanted: &str,
) -> Result<Option<PathBuf>, String> {
    if signed_in(main)?.as_deref() == Some(wanted) {
        return Ok(None);
    }
    let own = root.join(id);
    let mut occupied = false;
    for entry in std::fs::read_dir(root).map_err(|e| e.to_string())? {
        let dir = entry.map_err(|e| e.to_string())?.path();
        if !dir.is_dir() {
            continue;
        }
        let home = dir.join("home");
        if signed_in(&home)?.as_deref() == Some(wanted) {
            return Ok(Some(dir));
        }
        if dir == own && home.join("auth.json").exists() {
            occupied = true;
        }
    }
    if occupied {
        return Err(
            "This profile is signed in to another account. Switch accounts in ChatGPT.".into(),
        );
    }
    Ok(Some(own))
}

#[cfg(target_os = "macos")]
fn launcher(dir: Option<&Path>) -> Command {
    let mut cmd = Command::new("/usr/bin/open");
    if let Some(dir) = dir {
        let profile = dir.join("profile");
        cmd.args(["-n", "--env"])
            .arg(format!("CODEX_HOME={}", dir.join("home").display()))
            .arg("--env")
            .arg(format!(
                "CODEX_ELECTRON_USER_DATA_PATH={}",
                profile.display()
            ))
            .args(["-a", "ChatGPT", "--args"])
            .arg(format!("--user-data-dir={}", profile.display()));
    } else {
        cmd.args(["-n", "-a", "ChatGPT"]);
    }
    cmd.env_remove("CODEX_HOME")
        .env_remove("CODEX_ELECTRON_USER_DATA_PATH");
    cmd
}

#[cfg(windows)]
fn launcher(dir: Option<&Path>) -> Command {
    use std::os::windows::process::CommandExt;
    let mut cmd = Command::new("powershell.exe");
    cmd.creation_flags(0x08000000)
        .env("PACEBAR_PROFILE", dir.unwrap_or(Path::new("")))
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            include_str!("chatgpt_windows.ps1"),
        ]);
    cmd
}

#[tauri::command]
pub async fn open_chatgpt_desktop(account_id: String) -> Result<(), String> {
    #[cfg(any(target_os = "macos", windows))]
    return tauri::async_runtime::spawn_blocking(move || launch(&account_id))
        .await
        .map_err(|e| e.to_string())?;
    #[cfg(not(any(target_os = "macos", windows)))]
    Err(format!(
        "ChatGPT Desktop is unavailable on this platform for {account_id}"
    ))
}

#[cfg(any(target_os = "macos", windows))]
fn launch(id: &str) -> Result<(), String> {
    let wanted = account_identity(id)?;
    let root = profiles_root()?;
    std::fs::create_dir_all(&root).map_err(|e| e.to_string())?;
    let dir = select_profile(&root, &main_home()?, id, &wanted)?;
    if let Some(dir) = &dir {
        for folder in ["home", "profile"] {
            let mut builder = std::fs::DirBuilder::new();
            #[cfg(unix)]
            {
                use std::os::unix::fs::DirBuilderExt;
                builder.mode(0o700);
            }
            builder
                .recursive(true)
                .create(dir.join(folder))
                .map_err(|e| e.to_string())?;
        }
    }
    let result = launcher(dir.as_deref())
        .output()
        .map_err(|e| format!("Cannot open ChatGPT: {e}"))?;
    if !result.status.success() {
        return Err(format!(
            "Cannot open ChatGPT: {}",
            String::from_utf8_lossy(&result.stderr).trim()
        ));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn credentials(user: &str, workspace: &str) -> Value {
        let claims = json!({"https://api.openai.com/auth": {
            "chatgpt_user_id": user, "chatgpt_account_id": workspace
        }});
        let payload = URL_SAFE_NO_PAD.encode(claims.to_string());
        json!({"access_token":format!("header.{payload}.signature")})
    }

    #[test]
    fn distinguishes_users_and_workspaces() {
        let key = identity(&credentials("a", "team")).unwrap();
        assert_ne!(identity(&credentials("b", "team")).unwrap(), key);
        assert_ne!(identity(&credentials("a", "other")).unwrap(), key);
        assert!(identity(&credentials("", "team")).is_none());
        assert!(identity(&json!({"access_token":"broken"})).is_none());
    }

    #[test]
    fn reuses_matching_profiles_and_keeps_new_sign_ins_separate() {
        let temp = std::env::temp_dir().join(uuid::Uuid::new_v4().to_string());
        let root = temp.join("profiles");
        let main = temp.join("main");
        let extra = root.join("extra");
        for (home, user) in [(main.clone(), "a"), (extra.join("home"), "b")] {
            std::fs::create_dir_all(&home).unwrap();
            let auth = json!({"tokens":credentials(user, "team")});
            std::fs::write(home.join("auth.json"), auth.to_string()).unwrap();
        }
        let pick = |id, wanted| select_profile(&root, &main, id, wanted);
        assert_eq!(pick("new", "team:a").unwrap(), None);
        assert_eq!(pick("new", "team:b").unwrap(), Some(extra));
        assert_eq!(pick("new", "team:c").unwrap(), Some(root.join("new")));
        assert!(pick("extra", "team:c").is_err());
        std::fs::remove_dir_all(temp).unwrap();
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn mac_launch_passes_both_directories_as_whole_arguments() {
        let cmd = launcher(Some(Path::new("/test/Work Account")));
        let args: Vec<_> = cmd.get_args().map(|arg| arg.to_str().unwrap()).collect();
        assert!(args.contains(&"CODEX_HOME=/test/Work Account/home"));
        assert!(args.contains(&"CODEX_ELECTRON_USER_DATA_PATH=/test/Work Account/profile"));
        assert!(args.contains(&"--user-data-dir=/test/Work Account/profile"));
    }
}
