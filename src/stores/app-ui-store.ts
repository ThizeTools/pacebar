import { create } from "zustand"
import type { ActiveView } from "@/components/side-nav"

type AppUiStore = {
  activeView: ActiveView
  showAbout: boolean
  showQuitConfirm: boolean
  /** A downloaded Pacebar update is waiting for a restart (drives the widget/Dock update dot). */
  updateReady: boolean
  setActiveView: (view: ActiveView) => void
  setShowAbout: (value: boolean) => void
  setShowQuitConfirm: (value: boolean) => void
  setUpdateReady: (value: boolean) => void
  resetState: () => void
}

const initialState = {
  activeView: "home" as ActiveView,
  showAbout: false,
  showQuitConfirm: false,
  updateReady: false,
}

export const useAppUiStore = create<AppUiStore>((set) => ({
  ...initialState,
  setActiveView: (view) => set({ activeView: view }),
  setShowAbout: (value) => set({ showAbout: value }),
  setShowQuitConfirm: (value) => set({ showQuitConfirm: value }),
  setUpdateReady: (value) => set({ updateReady: value }),
  resetState: () => set(initialState),
}))
