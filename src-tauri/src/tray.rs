use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::AppHandle;
use tauri_plugin_store::StoreExt;

use std::sync::Mutex;
use std::time::{Duration, Instant};

use crate::panel::toggle_panel_from_tray;

const LOG_LEVEL_STORE_KEY: &str = "logLevel";
const TRAY_ID: &str = "tray";
const TRAY_CLICK_DEBOUNCE_MS: u64 = 250;

static LAST_TRAY_CLICK: Mutex<Option<Instant>> = Mutex::new(None);

fn get_stored_log_level(app_handle: &AppHandle) -> log::LevelFilter {
    let store = match app_handle.store("settings.json") {
        Ok(s) => s,
        Err(_) => return log::LevelFilter::Error,
    };
    let value = store.get(LOG_LEVEL_STORE_KEY);
    let level_str = value.and_then(|v| v.as_str().map(|s| s.to_string()));
    match level_str.as_deref() {
        Some("error") => log::LevelFilter::Error,
        Some("warn") => log::LevelFilter::Warn,
        Some("info") => log::LevelFilter::Info,
        Some("debug") => log::LevelFilter::Debug,
        Some("trace") => log::LevelFilter::Trace,
        _ => log::LevelFilter::Error, // Default: least verbose
    }
}

/// Left or right click opens the panel; there is no tray menu (Quit lives in the panel).
fn is_click(button: MouseButton, button_state: MouseButtonState) -> bool {
    matches!(button, MouseButton::Left | MouseButton::Right)
        && matches!(button_state, MouseButtonState::Up | MouseButtonState::Down)
}

fn should_handle_tray_click() -> bool {
    let now = Instant::now();
    let Ok(mut last) = LAST_TRAY_CLICK.lock() else {
        return true;
    };
    if last
        .map(|t| now.duration_since(t) < Duration::from_millis(TRAY_CLICK_DEBOUNCE_MS))
        .unwrap_or(false)
    {
        return false;
    }
    *last = Some(now);
    true
}

fn toggle_panel_from_tray_event(app_handle: &AppHandle, event: TrayIconEvent) {
    let TrayIconEvent::Click {
        button,
        button_state,
        rect: _,
        ..
    } = event
    else {
        return;
    };

    if !is_click(button, button_state) || !should_handle_tray_click() {
        return;
    }

    log::debug!("tray click: toggling main window");
    toggle_panel_from_tray(app_handle);
}

/// macOS: monochrome template image so the menu bar tints it for light/dark.
#[cfg(target_os = "macos")]
pub(crate) fn tray_icon(app_handle: &AppHandle) -> tauri::Result<tauri::image::Image<'static>> {
    use tauri::Manager;
    let path = app_handle
        .path()
        .resolve("icons/tray-icon.png", tauri::path::BaseDirectory::Resource)?;
    tauri::image::Image::from_path(path)
}

/// Windows/Linux: same icon as the taskbar/window icon.
#[cfg(not(target_os = "macos"))]
fn tray_icon(app_handle: &AppHandle) -> tauri::Result<tauri::image::Image<'static>> {
    Ok(app_handle
        .default_window_icon()
        .expect("default window icon must be configured")
        .clone()
        .to_owned())
}

pub fn create(app_handle: &AppHandle) -> tauri::Result<()> {
    let icon = tray_icon(app_handle)?;

    // Load persisted log level
    log::set_max_level(get_stored_log_level(app_handle));

    TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon)
        .icon_as_template(cfg!(target_os = "macos"))
        .tooltip("Pacebar")
        .on_tray_icon_event(|tray, event| {
            toggle_panel_from_tray_event(tray.app_handle(), event);
        })
        .build(app_handle)?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{is_click, should_handle_tray_click};
    use tauri::tray::{MouseButton, MouseButtonState};

    #[test]
    fn left_and_right_click_open_the_panel() {
        assert!(is_click(MouseButton::Left, MouseButtonState::Up));
        assert!(is_click(MouseButton::Left, MouseButtonState::Down));
        assert!(is_click(MouseButton::Right, MouseButtonState::Up));
        assert!(!is_click(MouseButton::Middle, MouseButtonState::Up));
    }

    #[test]
    fn debounces_rapid_tray_clicks() {
        assert!(should_handle_tray_click());
        assert!(!should_handle_tray_click());
    }
}
