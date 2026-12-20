//! macOS: several copies of one app (e.g. Claude Desktop, one per account) share a bundle id, so the Dock shows
//! one tile per copy and no tile says which process it belongs to. This module pairs tiles with processes and
//! tells each process's Claude account.

use core_foundation::array::{CFArray, CFArrayRef};
use core_foundation::base::{CFType, CFTypeRef, TCFType};
use core_foundation::dictionary::{CFDictionary, CFDictionaryRef};
use core_foundation::string::{CFString, CFStringRef};
use objc2_app_kit::NSRunningApplication;
use objc2_foundation::NSString;
use std::ffi::c_void;
use std::path::PathBuf;

/// Pairs an app's running Dock tiles with its processes. Pairs are learned as copies launch and kept while both
/// live. With no pair known, the pinned tile takes the guessed copy and the other tiles take the processes no tile
/// has, oldest first (the Dock adds tiles in launch order). A click fixes a wrong pair (see `pin`).
pub(super) struct Owners<T> {
    pairs: Vec<(T, i32)>,
}

// Manual: `T` (a CF object) has no `Default`.
impl<T> Default for Owners<T> {
    fn default() -> Self {
        Self { pairs: Vec::new() }
    }
}

impl<T: PartialEq + Clone> Owners<T> {
    /// `tiles`: the app's running tiles in Dock order; `pids`: its processes, oldest first; `pinned`: the app's
    /// pinned tile and the process guessed for it. Each tile's process. Known pairs stay; with no pair known, the
    /// pinned tile takes the guessed copy and the other tiles take the free processes oldest first.
    pub(super) fn update(&mut self, tiles: &[T], pids: &[i32], pinned: Option<(&T, i32)>) -> Vec<Option<i32>> {
        self.pairs.retain(|(tile, pid)| tiles.contains(tile) && pids.contains(pid));
        if let Some((tile, pid)) = pinned {
            let free = !self.pairs.iter().any(|(t, p)| t == tile || *p == pid);
            if free && tiles.contains(tile) && pids.contains(&pid) {
                self.pairs.push((tile.clone(), pid));
            }
        }
        let free: Vec<i32> = pids
            .iter()
            .copied()
            .filter(|pid| !self.pairs.iter().any(|(_, p)| p == pid))
            .collect();
        let mut free = free.into_iter();
        tiles
            .iter()
            .map(|tile| {
                if let Some((_, pid)) = self.pairs.iter().find(|(t, _)| t == tile) {
                    return Some(*pid);
                }
                let pid = free.next()?;
                self.pairs.push((tile.clone(), pid));
                Some(pid)
            })
            .collect()
    }

    /// A click on `tile` brought `pid` to the front: they belong together. The tile's old process and the process's
    /// old tile pair up instead (with two copies, that fixes both tiles).
    pub(super) fn pin(&mut self, tile: &T, pid: i32) {
        let old_pid = self.pairs.iter().position(|(t, _)| t == tile).map(|i| self.pairs.remove(i).1);
        let old_tile = self.pairs.iter().position(|(_, p)| *p == pid).map(|i| self.pairs.remove(i).0);
        self.pairs.push((tile.clone(), pid));
        if let (Some(old_tile), Some(old_pid)) = (old_tile, old_pid) {
            self.pairs.push((old_tile, old_pid));
        }
    }
}

/// Running processes of the app with this bundle id, oldest first.
pub(super) fn app_pids(bundle_id: &str) -> Vec<i32> {
    let apps = NSRunningApplication::runningApplicationsWithBundleIdentifier(&NSString::from_str(bundle_id));
    let mut pids: Vec<i32> = apps
        .iter()
        .filter(|app| !app.isTerminated())
        .map(|app| app.processIdentifier())
        .collect();
    pids.sort_by_key(|pid| (start_time(*pid).unwrap_or(u64::MAX), *pid));
    pids
}

/// When the process started, in microseconds since the epoch.
fn start_time(pid: i32) -> Option<u64> {
    // SAFETY: `info` is a zeroed plain-data struct and the size passed is its size, so the kernel writes
    // only inside it; the call fully succeeded only when it returns exactly that size.
    unsafe {
        let mut info: libc::proc_bsdinfo = std::mem::zeroed();
        let size = std::mem::size_of::<libc::proc_bsdinfo>() as i32;
        let read = libc::proc_pidinfo(pid, libc::PROC_PIDTBSDINFO, 0, &mut info as *mut _ as *mut c_void, size);
        (read == size).then(|| info.pbi_start_tvsec * 1_000_000 + info.pbi_start_tvusec)
    }
}

/// The process's argv (`None` when it cannot be read, e.g. the process is gone).
fn process_args(pid: i32) -> Option<Vec<String>> {
    let mut mib = [libc::CTL_KERN, libc::KERN_PROCARGS2, pid];
    let mut size: libc::size_t = 0;
    // SAFETY: `mib` has 3 entries; a null buffer only asks for the size, written to `size`.
    let status = unsafe {
        libc::sysctl(mib.as_mut_ptr(), 3, std::ptr::null_mut(), &mut size, std::ptr::null_mut(), 0)
    };
    if status != 0 || size == 0 {
        return None;
    }
    let mut buf = vec![0u8; size];
    // SAFETY: `buf` is `size` bytes long and `size` tells the kernel so; it writes at most that many bytes.
    let status = unsafe {
        libc::sysctl(mib.as_mut_ptr(), 3, buf.as_mut_ptr() as *mut c_void, &mut size, std::ptr::null_mut(), 0)
    };
    if status != 0 {
        return None;
    }
    buf.truncate(size);
    parse_procargs(&buf)
}

/// Parses a `KERN_PROCARGS2` buffer: `argc` (native-endian i32), the exec path, NUL padding, then `argc`
/// NUL-terminated argv strings (the environment after them is ignored). `None` when the buffer is cut short.
fn parse_procargs(buf: &[u8]) -> Option<Vec<String>> {
    let argc = i32::from_ne_bytes(buf.get(..4)?.try_into().ok()?);
    let mut pos = 4 + buf.get(4..)?.iter().position(|b| *b == 0)? + 1;
    while buf.get(pos) == Some(&0) {
        pos += 1;
    }
    let mut args = Vec::new();
    for _ in 0..argc.max(0) {
        let len = buf.get(pos..)?.iter().position(|b| *b == 0)?;
        args.push(String::from_utf8_lossy(&buf[pos..pos + len]).into_owned());
        pos += len + 1;
    }
    Some(args)
}

/// The `--user-data-dir=` folder the process was started with.
fn user_data_dir(args: &[String]) -> Option<PathBuf> {
    args.iter().find_map(|arg| arg.strip_prefix("--user-data-dir=")).map(PathBuf::from)
}

/// The copy started without `--user-data-dir` (the app's own data folder): the one opened from the Dock or at login.
/// An unreadable argv never counts as it.
pub(super) fn main_pid(pids: &[i32]) -> Option<i32> {
    pids.iter().copied().find(|pid| process_args(*pid).is_some_and(|args| user_data_dir(&args).is_none()))
}

#[link(name = "CoreFoundation", kind = "framework")]
unsafe extern "C" {
    fn CFPreferencesCopyAppValue(key: CFStringRef, application_id: CFStringRef) -> CFTypeRef;
}

/// Whether the app with this bundle id is pinned in the Dock (the Dock's `persistent-apps` preference).
pub(super) fn pinned_in_dock(bundle_id: &str) -> bool {
    let key = CFString::new("persistent-apps");
    let domain = CFString::new("com.apple.dock");
    // SAFETY: `key` and `domain` are live CFStrings; a non-NULL result is owned by us (Copy rule), so it is wrapped
    // under the create rule; NULL means the preference does not exist.
    let value = unsafe {
        let ptr = CFPreferencesCopyAppValue(key.as_concrete_TypeRef(), domain.as_concrete_TypeRef());
        if ptr.is_null() {
            return false;
        }
        CFType::wrap_under_create_rule(ptr)
    };
    pinned_bundle_ids(&value).iter().any(|id| id == bundle_id)
}

/// Bundle ids of the entries of the Dock's `persistent-apps` array (`tile-data` > `bundle-identifier`). Anything of
/// an unexpected type is skipped.
fn pinned_bundle_ids(persistent_apps: &CFType) -> Vec<String> {
    if persistent_apps.type_of() != CFArray::<CFType>::type_id() {
        return Vec::new();
    }
    // SAFETY: the type id was just checked, so the object really is a CFArray; the Get rule retains it.
    let array = unsafe { CFArray::<CFType>::wrap_under_get_rule(persistent_apps.as_CFTypeRef() as CFArrayRef) };
    array
        .iter()
        .filter_map(|entry| {
            let tile_data = dictionary_value(&entry, "tile-data")?;
            dictionary_value(&tile_data, "bundle-identifier")?.downcast_into::<CFString>().map(|id| id.to_string())
        })
        .collect()
}

/// The value of `key` in `value` when it is a CFDictionary holding it.
fn dictionary_value(value: &CFType, key: &str) -> Option<CFType> {
    if value.type_of() != CFDictionary::<CFType, CFType>::type_id() {
        return None;
    }
    // SAFETY: the type id was just checked, so the object really is a CFDictionary; the Get rule retains it.
    let dictionary =
        unsafe { CFDictionary::<CFString, CFType>::wrap_under_get_rule(value.as_CFTypeRef() as CFDictionaryRef) };
    dictionary.find(CFString::new(key)).map(|found| found.clone())
}

/// Match the app process to the signed-in profile.
/// Unreadable argv gives `None`, never the default folder.
pub(super) fn process_account(pid: i32, bundle: &str) -> Option<String> {
    let args = process_args(pid)?;
    if bundle == "com.openai.codex" {
        return crate::chatgpt_desktop::process_identity(user_data_dir(&args).as_deref());
    }
    crate::claude_desktop::signed_in_account(user_data_dir(&args).as_deref())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn startup_pairs_tiles_with_processes_in_order() {
        let mut owners = Owners::default();
        assert_eq!(owners.update(&["a", "b"], &[10, 20], None), vec![Some(10), Some(20)]);
    }

    #[test]
    fn a_new_launch_adds_a_tile_and_keeps_old_pairs() {
        let mut owners = Owners::default();
        owners.update(&["a", "b"], &[10, 20], None);
        assert_eq!(owners.update(&["a", "b", "c"], &[10, 20, 30], None), vec![Some(10), Some(20), Some(30)]);
    }

    #[test]
    fn a_pinned_tile_taken_by_a_new_copy_keeps_the_other_pairing() {
        let mut owners = Owners::default();
        owners.update(&["pinned", "x"], &[10, 20], None);
        // 10 quits: the pinned tile stops running and drops out of the running tiles.
        assert_eq!(owners.update(&["x"], &[20], None), vec![Some(20)]);
        // A new copy (30) takes the pinned tile; launch order alone would say pinned = 20.
        assert_eq!(owners.update(&["pinned", "x"], &[20, 30], None), vec![Some(30), Some(20)]);
    }

    #[test]
    fn a_tile_without_a_free_process_has_no_owner() {
        let mut owners = Owners::default();
        assert_eq!(owners.update(&["a", "b"], &[10], None), vec![Some(10), None]);
    }

    #[test]
    fn a_restart_gives_the_pinned_tile_the_guessed_copy() {
        let mut owners = Owners::default();
        assert_eq!(owners.update(&["pinned", "x"], &[10, 20], Some((&"pinned", 20))), vec![Some(20), Some(10)]);
    }

    #[test]
    fn the_guess_never_overrides_a_known_pair() {
        let mut owners = Owners::default();
        assert_eq!(owners.update(&["pinned", "x"], &[10, 20], None), vec![Some(10), Some(20)]);
        assert_eq!(owners.update(&["pinned", "x"], &[10, 20], Some((&"pinned", 20))), vec![Some(10), Some(20)]);
    }

    #[test]
    fn a_guess_for_a_process_paired_elsewhere_is_ignored() {
        let mut owners = Owners::default();
        owners.update(&["x"], &[20], None);
        assert_eq!(owners.update(&["pinned", "x"], &[10, 20], Some((&"pinned", 20))), vec![Some(10), Some(20)]);
    }

    #[test]
    fn a_guess_for_a_pinned_tile_that_is_not_running_does_nothing() {
        let mut owners = Owners::default();
        assert_eq!(owners.update(&["x"], &[10], Some((&"pinned", 10))), vec![Some(10)]);
    }

    #[test]
    fn a_click_swaps_two_copies() {
        let mut owners = Owners::default();
        owners.update(&["a", "b"], &[10, 20], None);
        owners.pin(&"a", 20);
        assert_eq!(owners.update(&["a", "b"], &[10, 20], None), vec![Some(20), Some(10)]);
    }

    #[test]
    fn a_click_confirming_the_pair_changes_nothing() {
        let mut owners = Owners::default();
        owners.update(&["a", "b"], &[10, 20], None);
        owners.pin(&"a", 10);
        assert_eq!(owners.update(&["a", "b"], &[10, 20], None), vec![Some(10), Some(20)]);
    }

    #[test]
    fn a_click_before_any_pairing_is_kept() {
        let mut owners = Owners::default();
        owners.pin(&"b", 10);
        assert_eq!(owners.update(&["a", "b"], &[10, 20], None), vec![Some(20), Some(10)]);
    }

    #[test]
    fn the_main_copy_is_the_one_without_a_data_dir() {
        let me = std::process::id() as i32;
        assert_eq!(main_pid(&[me]), Some(me));
        assert_eq!(main_pid(&[]), None);
    }

    fn cf_dictionary(pairs: &[(&str, CFType)]) -> CFType {
        let pairs: Vec<(CFString, CFType)> = pairs.iter().map(|(k, v)| (CFString::new(k), v.clone())).collect();
        CFDictionary::from_CFType_pairs(&pairs).as_CFType()
    }

    fn pinned_entry(bundle_id: &str) -> CFType {
        let tile_data = cf_dictionary(&[("bundle-identifier", CFString::new(bundle_id).as_CFType())]);
        cf_dictionary(&[("tile-data", tile_data)])
    }

    #[test]
    fn reads_pinned_bundle_ids_and_skips_odd_entries() {
        use core_foundation::number::CFNumber;
        let entries = vec![
            pinned_entry("com.a"),
            cf_dictionary(&[("tile-data", cf_dictionary(&[]))]),
            cf_dictionary(&[("other", CFNumber::from(1).as_CFType())]),
            CFString::new("junk").as_CFType(),
            pinned_entry("com.b"),
        ];
        let array = CFArray::from_CFTypes(&entries).as_CFType();
        assert_eq!(pinned_bundle_ids(&array), vec!["com.a".to_string(), "com.b".to_string()]);
        assert!(pinned_bundle_ids(&CFString::new("not an array").as_CFType()).is_empty());
    }

    /// `argc`, the exec path, three NUL padding bytes, argv, then one environment string.
    fn procargs() -> Vec<u8> {
        let mut buf = 2i32.to_ne_bytes().to_vec();
        buf.extend_from_slice(b"/A/Claude\0\0\0\0/A/Claude\0--user-data-dir=/x/y\0PATH=/bin\0");
        buf
    }

    #[test]
    fn parses_argv_after_the_exec_path_and_padding() {
        assert_eq!(
            parse_procargs(&procargs()),
            Some(vec!["/A/Claude".to_string(), "--user-data-dir=/x/y".to_string()])
        );
    }

    #[test]
    fn a_cut_or_empty_buffer_has_no_argv() {
        let mut buf = procargs();
        // Cut inside the second argv string (no terminator).
        buf.truncate(4 + b"/A/Claude\0\0\0\0/A/Claude\0--user-data".len());
        assert_eq!(parse_procargs(&buf), None);
        assert_eq!(parse_procargs(&[]), None);
    }

    #[test]
    fn finds_the_user_data_dir_flag() {
        let args = vec!["/A/Claude".to_string(), "--user-data-dir=/x/y".to_string()];
        assert_eq!(user_data_dir(&args), Some(PathBuf::from("/x/y")));
        assert_eq!(user_data_dir(&["/A/Claude".to_string()]), None);
    }
}
