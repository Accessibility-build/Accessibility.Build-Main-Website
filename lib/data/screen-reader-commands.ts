// Screen reader commands, task by task, for /reference/screen-reader-commands.
//
// Every command here was read in the vendor's own documentation on the date in
// SCREEN_READER_COMMANDS_CHECKED_ON. Each cell names the document it came from
// (see vendorDocuments). Nothing is taken from third-party cheat sheets, and
// nothing is filled in from memory: where a vendor documents no command for a
// task the cell says so instead of guessing.
//
// To update: open the documents in vendorDocuments again, correct the cells,
// then change the checked date and the version notes in screenReaders.
//
// This file has no imports on purpose, so the checking scripts can load it
// with plain node. No em or en dashes in any string.
//
// Key notation (parsed by parseKeys below, never shown raw):
//   A+B      keys pressed together
//   A > B    one step, then the next
//   A | B    either one
//   1~6      any key in the range
//   {words}  plain words that follow a step, not a key
//
// Prose fields (cell notes, steps, reader notes, modifier explanations) mark a
// key as [[notation]], for example "Press [[Shift]] again". The page renders
// those as kbd elements; plainText() gives the words for search and FAQ text.

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

/** The day every vendor document below was opened and read. */
export const SCREEN_READER_COMMANDS_CHECKED_ON = "2026-12-28"
/** The same date as the page prints it. */
export const SCREEN_READER_COMMANDS_CHECKED_LABEL = "28 December 2026"

// ---------------------------------------------------------------------------
// Screen readers
// ---------------------------------------------------------------------------

export type ScreenReaderId = "nvda" | "jaws" | "narrator" | "voiceover-mac" | "voiceover-ios" | "talkback"

export interface ScreenReaderInfo {
  id: ScreenReaderId
  /** Column heading. */
  name: string
  /** Short form for tight spaces. */
  shortName: string
  vendor: string
  platform: string
  /** True when the vendor publishes desktop and laptop key layouts. */
  hasLayouts: boolean
  /** The version the documents describe, in the vendor's words. */
  versionChecked: string
  /** How that version was established, and what the vendor does not state. */
  versionNote: string
  /** The modifier key, explained once above the table. */
  modifier: { label: string; explanation: string; source: VendorDocumentId }
  /** The main documents for this screen reader, most important first. */
  primaryDocuments: VendorDocumentId[]
  /** Things a tester should know before relying on the column. */
  notes: string[]
}

// ---------------------------------------------------------------------------
// Vendor documents
// ---------------------------------------------------------------------------

export interface VendorDocument {
  screenReader: ScreenReaderId
  title: string
  publisher: string
  url: string
  /** The product version the document says it describes, or what it leaves unsaid. */
  describes: string
}

const APPLE_MAC = "https://support.apple.com/guide/voiceover"
const APPLE_IPHONE = "https://support.apple.com/guide/iphone"
const APPLE_IPAD = "https://support.apple.com/guide/ipad"
const MS_NARRATOR = "https://support.microsoft.com/en-us/accessibility/windows/narrator"
const GOOGLE_A11Y = "https://support.google.com/accessibility/android/answer"
const MAC_VERSION = "macOS 27 (US English edition of the guide)"
const IOS_VERSION = "iOS 27"
const IPAD_VERSION = "iPadOS 27"
const TALKBACK_VERSION = "No single version stated"

export const vendorDocuments = {
  // NVDA
  "nvda-commands": {
    screenReader: "nvda",
    title: "NVDA 2026.3.3 Commands Quick Reference",
    publisher: "NV Access",
    url: "https://download.nvaccess.org/documentation/keyCommands.html",
    describes: "NVDA 2026.3.3",
  },
  "nvda-guide": {
    screenReader: "nvda",
    title: "NVDA 2026.3.3 User Guide",
    publisher: "NV Access",
    url: "https://download.nvaccess.org/documentation/userGuide.html",
    describes: "NVDA 2026.3.3",
  },
  // JAWS
  "jaws-hotkeys": {
    screenReader: "jaws",
    title: "JAWS Hotkeys",
    publisher: "Freedom Scientific",
    url: "https://www.freedomscientific.com/training/jaws/hotkeys/",
    describes: "No version stated on the page",
  },
  "jaws-keystrokes": {
    screenReader: "jaws",
    title: "JAWS Keystrokes (older page, last revised 2013-09-12)",
    publisher: "Freedom Scientific",
    url: "https://support.freedomscientific.com/content/html/jawshq/JAWS-Keystrokes.html",
    describes: "No version stated; the page is marked last revised 2013-09-12 and still lists Internet Explorer commands",
  },
  "jaws-surfsup-find": {
    screenReader: "jaws",
    title: "Surf's Up: The JAWS Find Command",
    publisher: "Freedom Scientific",
    url: "https://support.freedomscientific.com/SurfsUp/13-JAWSFind.htm",
    describes: "No version stated on the page",
  },
  "jaws-surfsup-tables": {
    screenReader: "jaws",
    title: "Surf's Up: Tables with JAWS",
    publisher: "Freedom Scientific",
    url: "https://support.freedomscientific.com/SurfsUp/8-Tables.htm",
    describes: "No version stated on the page",
  },
  "jaws-surfsup-forms": {
    screenReader: "jaws",
    title: "Surf's Up: Using Forms with JAWS",
    publisher: "Freedom Scientific",
    url: "https://support.freedomscientific.com/SurfsUp/9-Forms.htm",
    describes: "No version stated on the page",
  },
  "jaws-start-lesson": {
    screenReader: "jaws",
    title: "Starting JAWS and Setting up Hot Keys (trainer lesson, February 2015)",
    publisher: "Freedom Scientific",
    url: "https://doccenter.freedomscientific.com/doccenter/doccenter/rs11f929e9c511/2015-02-03_teacherstrainers-l1/02_StartingJAWSAndSettingUpHotKeys.htm",
    describes: "JAWS 16; the lesson is dated 3 February 2015",
  },
  "jaws-touch": {
    screenReader: "jaws",
    title: "JAWS Touch Gestures",
    publisher: "Freedom Scientific",
    url: "https://www.freedomscientific.com/training/jaws/jaws-touch-gestures/",
    describes: "No version stated on the page",
  },
  "jaws-whats-new": {
    screenReader: "jaws",
    title: "What's New in JAWS 2027 Screen Reading Software",
    publisher: "Freedom Scientific",
    url: "https://support.freedomscientific.com/Downloads/JAWS/JAWSWhatsNew",
    describes: "JAWS 2027",
  },
  // Narrator
  "narrator-commands": {
    screenReader: "narrator",
    title: "Appendix B: Narrator keyboard commands and touch gestures",
    publisher: "Microsoft Support",
    url: `${MS_NARRATOR}/appendix-b-narrator-keyboard-commands-and-touch-gestures`,
    describes: "Windows 11 (the page also has a Windows 10 tab)",
  },
  "narrator-intro": {
    screenReader: "narrator",
    title: "Chapter 1: Introducing Narrator",
    publisher: "Microsoft Support",
    url: `${MS_NARRATOR}/chapter-1-introducing-narrator`,
    describes: "Windows 11 (the page also has a Windows 10 tab)",
  },
  "narrator-basics": {
    screenReader: "narrator",
    title: "Chapter 2: Narrator basics",
    publisher: "Microsoft Support",
    url: `${MS_NARRATOR}/chapter-2-narrator-basics`,
    describes: "Windows 11 (the page also has a Windows 10 tab)",
  },
  "narrator-scan": {
    screenReader: "narrator",
    title: "Chapter 3: Using scan mode",
    publisher: "Microsoft Support",
    url: `${MS_NARRATOR}/chapter-3-using-scan-mode`,
    describes: "Windows 11 (the page also has a Windows 10 tab)",
  },
  "narrator-navigation": {
    screenReader: "narrator",
    title: "Chapter 5: Navigation",
    publisher: "Microsoft Support",
    url: `${MS_NARRATOR}/chapter-5-navigation`,
    describes: "Windows 11 (the page also has a Windows 10 tab)",
  },
  "narrator-touch": {
    screenReader: "narrator",
    title: "Chapter 6: Using Narrator with touch",
    publisher: "Microsoft Support",
    url: `${MS_NARRATOR}/chapter-6-using-narrator-with-touch`,
    describes: "Windows 11 (the page also has a Windows 10 tab)",
  },
  "narrator-customizing": {
    screenReader: "narrator",
    title: "Chapter 7: Customizing Narrator",
    publisher: "Microsoft Support",
    url: `${MS_NARRATOR}/chapter-7-customizing-narrator`,
    describes: "Windows 11 (the page also has a Windows 10 tab)",
  },
  // VoiceOver on macOS (VoiceOver User Guide for Mac)
  "vomac-general": {
    screenReader: "voiceover-mac",
    title: "VoiceOver general commands on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/general-commands-cpvokys01/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-orientation": {
    screenReader: "voiceover-mac",
    title: "VoiceOver orientation commands on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/orientation-commands-cpvokys03/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-navigation": {
    screenReader: "voiceover-mac",
    title: "VoiceOver navigation commands on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/navigation-commands-cpvokys04/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-interaction": {
    screenReader: "voiceover-mac",
    title: "VoiceOver interaction commands on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/interaction-commands-cpvokys07/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-text": {
    screenReader: "voiceover-mac",
    title: "VoiceOver text commands on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/text-commands-cpvokys06/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-web": {
    screenReader: "voiceover-mac",
    title: "VoiceOver web commands on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/web-commands-vo27972/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-search": {
    screenReader: "voiceover-mac",
    title: "VoiceOver search commands on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/search-commands-cpvokys08/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-quicknav": {
    screenReader: "voiceover-mac",
    title: "Use VoiceOver Quick Nav in apps and webpages on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/quick-nav-vo27943/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-rotor": {
    screenReader: "voiceover-mac",
    title: "Use the VoiceOver rotor on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/voiceover-rotor-mchlp2719/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-onoff": {
    screenReader: "voiceover-mac",
    title: "Turn VoiceOver on or off on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/turn-voiceover-on-or-off-vo2682/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-keyboard": {
    screenReader: "voiceover-mac",
    title: "Control your Mac using keyboard commands with VoiceOver",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/control-your-mac-with-keyboard-commands-vo2681/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-tables": {
    screenReader: "voiceover-mac",
    title: "Use VoiceOver to work with tables, graphs, and charts on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/tables-graphs-and-charts-mchlp2723/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-webtables": {
    screenReader: "voiceover-mac",
    title: "Use VoiceOver to navigate webpage tables on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/webpage-tables-vo27958/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-readtext": {
    screenReader: "voiceover-mac",
    title: "Use VoiceOver to read text on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/read-text-vo2706/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-curtain": {
    screenReader: "voiceover-mac",
    title: "Use the VoiceOver screen curtain on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/use-the-screen-curtain-vo2726/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-caption": {
    screenReader: "voiceover-mac",
    title: "Use the VoiceOver braille panel and caption panel on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/use-the-braille-and-caption-panel-unac078/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-ignore": {
    screenReader: "voiceover-mac",
    title: "Make VoiceOver ignore the next keypress on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/make-voiceover-ignore-the-next-keypress-vo2722/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-learn": {
    screenReader: "voiceover-mac",
    title: "Learn and practice VoiceOver on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/learn-and-practice-voiceover-mchlp2687/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-landmarks": {
    screenReader: "voiceover-mac",
    title: "Use VoiceOver to navigate webpages using landmarks on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/by-landmarks-vo35709/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-find": {
    screenReader: "voiceover-mac",
    title: "Use VoiceOver to navigate by Find, attributes, or letters on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/search-with-find-attributes-or-letters-vo14100/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-voice": {
    screenReader: "voiceover-mac",
    title: "Change the VoiceOver voice on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/change-the-voiceover-voice-unac009/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-trackpad": {
    screenReader: "voiceover-mac",
    title: "Standard trackpad gestures for VoiceOver on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/standard-trackpad-gestures-vo27992/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-gesturesrotor": {
    screenReader: "voiceover-mac",
    title: "Use the trackpad gestures rotor with VoiceOver on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/use-the-trackpad-gestures-rotor-vo28035/10/mac/27`,
    describes: MAC_VERSION,
  },
  "vomac-customize": {
    screenReader: "voiceover-mac",
    title: "Customize key commands and trackpad gestures for VoiceOver on Mac",
    publisher: "Apple Support",
    url: `${APPLE_MAC}/customize-key-commands-and-trackpad-gestures-vo14096/10/mac/27`,
    describes: MAC_VERSION,
  },
  // VoiceOver on iOS and iPadOS (iPhone User Guide and iPad User Guide)
  "voios-gestures": {
    screenReader: "voiceover-ios",
    title: "Use VoiceOver gestures on iPhone",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/use-voiceover-gestures-iph3e2e2281/ios`,
    describes: IOS_VERSION,
  },
  "voios-onoff": {
    screenReader: "voiceover-ios",
    title: "Turn on and practice VoiceOver on iPhone",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/turn-on-and-practice-voiceover-iph3e2e415f/ios`,
    describes: IOS_VERSION,
  },
  "voios-shortcut": {
    screenReader: "voiceover-ios",
    title: "Quickly turn accessibility features on or off on iPhone",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/quickly-turn-accessibility-features-on-or-off-iph3e2e31a5/ios`,
    describes: IOS_VERSION,
  },
  "voios-rotor": {
    screenReader: "voiceover-ios",
    title: "Control VoiceOver using the rotor on iPhone",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/control-voiceover-using-the-rotor-iph3e2e3a6d/ios`,
    describes: IOS_VERSION,
  },
  "voios-operate": {
    screenReader: "voiceover-ios",
    title: "Operate iPhone when VoiceOver is on",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/operate-iphone-when-voiceover-is-on-iph3e2e2329/ios`,
    describes: IOS_VERSION,
  },
  "voios-keyboard": {
    screenReader: "voiceover-ios",
    title: "Use VoiceOver on iPhone with an Apple external keyboard",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/use-voiceover-with-an-external-keyboard-iph6c494dc6/ios`,
    describes: IOS_VERSION,
  },
  "voios-settings": {
    screenReader: "voiceover-ios",
    title: "Change your VoiceOver settings on iPhone",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/change-your-voiceover-settings-iphfa3d32c50/ios`,
    describes: IOS_VERSION,
  },
  "voios-apps": {
    screenReader: "voiceover-ios",
    title: "Use VoiceOver in apps on iPhone",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/use-voiceover-in-apps-iphe4ee74be8/ios`,
    describes: IOS_VERSION,
  },
  "voios-typing": {
    screenReader: "voiceover-ios",
    title: "Use the onscreen keyboard with VoiceOver on iPhone",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/use-the-onscreen-keyboard-iph3e2e3d1d/ios`,
    describes: IOS_VERSION,
  },
  "voios-customize": {
    screenReader: "voiceover-ios",
    title: "Customize VoiceOver gestures and keyboard shortcuts on iPhone",
    publisher: "Apple Support",
    url: `${APPLE_IPHONE}/customize-gestures-and-keyboard-shortcuts-iph59a8e6fd2/ios`,
    describes: IOS_VERSION,
  },
  "voipad-gestures": {
    screenReader: "voiceover-ios",
    title: "Use VoiceOver gestures on iPad",
    publisher: "Apple Support",
    url: `${APPLE_IPAD}/use-voiceover-gestures-ipad9a246584/ipados`,
    describes: IPAD_VERSION,
  },
  "voipad-onoff": {
    screenReader: "voiceover-ios",
    title: "Turn on and practice VoiceOver on iPad",
    publisher: "Apple Support",
    url: `${APPLE_IPAD}/turn-on-and-practice-voiceover-ipad9a246898/ipados`,
    describes: IPAD_VERSION,
  },
  "voipad-shortcut": {
    screenReader: "voiceover-ios",
    title: "Quickly turn accessibility features on or off on iPad",
    publisher: "Apple Support",
    url: `${APPLE_IPAD}/quickly-turn-accessibility-features-on-or-off-ipad9a245f9e/ipados`,
    describes: IPAD_VERSION,
  },
  "voipad-operate": {
    screenReader: "voiceover-ios",
    title: "Operate iPad when VoiceOver is on",
    publisher: "Apple Support",
    url: `${APPLE_IPAD}/operate-ipad-when-voiceover-is-on-ipad9a24752e/ipados`,
    describes: IPAD_VERSION,
  },
  "voipad-keyboard": {
    screenReader: "voiceover-ios",
    title: "Use VoiceOver on iPad with an Apple external keyboard",
    publisher: "Apple Support",
    url: `${APPLE_IPAD}/use-voiceover-with-an-external-keyboard-ipad9a246749/ipados`,
    describes: IPAD_VERSION,
  },
  // TalkBack (Android Accessibility Help)
  "talkback-gestures": {
    screenReader: "talkback",
    title: "Use TalkBack gestures",
    publisher: "Android Accessibility Help (Google)",
    url: `${GOOGLE_A11Y}/6151827`,
    describes: "Separate tables for TalkBack 9.1 and up, and 8.2 and lower",
  },
  "talkback-start": {
    screenReader: "talkback",
    title: "Get started on Android with TalkBack",
    publisher: "Android Accessibility Help (Google)",
    url: `${GOOGLE_A11Y}/6283677`,
    describes: TALKBACK_VERSION,
  },
  "talkback-on": {
    screenReader: "talkback",
    title: "Turn on TalkBack",
    publisher: "Android Accessibility Help (Google)",
    url: `${GOOGLE_A11Y}/6007100`,
    describes: TALKBACK_VERSION,
  },
  "talkback-off": {
    screenReader: "talkback",
    title: "Turn off TalkBack",
    publisher: "Android Accessibility Help (Google)",
    url: `${GOOGLE_A11Y}/14252950`,
    describes: TALKBACK_VERSION,
  },
  "talkback-menu": {
    screenReader: "talkback",
    title: "Use the TalkBack menu & reading controls",
    publisher: "Android Accessibility Help (Google)",
    url: `${GOOGLE_A11Y}/6007066`,
    describes: TALKBACK_VERSION,
  },
  "talkback-navigate": {
    screenReader: "talkback",
    title: "Navigate your device with TalkBack",
    publisher: "Android Accessibility Help (Google)",
    url: `${GOOGLE_A11Y}/6006598`,
    describes: TALKBACK_VERSION,
  },
  "talkback-keyboard": {
    screenReader: "talkback",
    title: "Use TalkBack keyboard shortcuts",
    publisher: "Android Accessibility Help (Google)",
    url: `${GOOGLE_A11Y}/6110948`,
    describes: "Default keymap and Enhanced keymap; the Enhanced keymap is on by default from TalkBack 16.2",
  },
  "talkback-chrome": {
    screenReader: "talkback",
    title: "Use TalkBack to browse the web with Chrome",
    publisher: "Android Accessibility Help (Google)",
    url: `${GOOGLE_A11Y}/2633135`,
    describes: TALKBACK_VERSION,
  },
  "talkback-settings": {
    screenReader: "talkback",
    title: "Learn about TalkBack settings & privacy",
    publisher: "Android Accessibility Help (Google)",
    url: `${GOOGLE_A11Y}/6006589`,
    describes: "Settings on TalkBack 9.1 and up",
  },
} as const satisfies Record<string, VendorDocument>

export type VendorDocumentId = keyof typeof vendorDocuments

// ---------------------------------------------------------------------------
// The six screen readers, in column order
// ---------------------------------------------------------------------------

export const screenReaders: ScreenReaderInfo[] = [
  {
    id: "nvda",
    name: "NVDA",
    shortName: "NVDA",
    vendor: "NV Access",
    platform: "Windows",
    hasLayouts: true,
    versionChecked: "NVDA 2026.3.3",
    versionNote:
      "The Commands Quick Reference and the User Guide are both titled NVDA 2026.3.3, which was the stable release on the NV Access download page on the day of the check.",
    modifier: {
      label: "NVDA",
      explanation:
        "The NVDA modifier key. By default both [[Insert]] and the numeric keypad [[Insert]] are NVDA keys. NVDA can also be set to use [[Caps Lock]].",
      source: "nvda-guide",
    },
    primaryDocuments: ["nvda-commands", "nvda-guide"],
    notes: [
      "NVDA ships with a desktop layout and a laptop layout. The desktop layout is the default and leans on the numeric keypad with [[Num Lock]] off.",
      "Single letter navigation, the Elements List and Find work in browse mode. In focus mode the same keys type into the control.",
      "NV Access calls its commands configurable, so these are the defaults. The exception it names is [[Ctrl+Alt+N]], a Windows shortcut that cannot be reassigned in the Input Gestures dialog.",
    ],
  },
  {
    id: "jaws",
    name: "JAWS",
    shortName: "JAWS",
    vendor: "Freedom Scientific",
    platform: "Windows",
    hasLayouts: true,
    versionChecked: "Undated web pages; JAWS 2027 is the current release",
    versionNote:
      "None of the JAWS keystroke pages read states a version. Freedom Scientific's download page listed JAWS 2027.2610.428 (November 2026) as the latest release on the day of the check, so treat this column as the vendor's current web documentation, not as a JAWS 2027 manual.",
    modifier: {
      label: "Insert or Caps Lock",
      explanation:
        "Freedom Scientific's keystroke tables write [[Insert]] in the desktop column and [[Caps Lock]] in the laptop column, so this page prints the key itself.",
      source: "jaws-hotkeys",
    },
    primaryDocuments: [
      "jaws-hotkeys",
      "jaws-touch",
      "jaws-surfsup-tables",
      "jaws-surfsup-forms",
      "jaws-surfsup-find",
      "jaws-whats-new",
      "jaws-keystrokes",
      "jaws-start-lesson",
    ],
    notes: [
      "Read for this column: the JAWS Hotkeys and JAWS Touch Gestures pages, the Surf's Up lessons on tables, forms and JAWS Find, What's New in JAWS 2027, the older JAWS Keystrokes page and a 2015 trainer lesson. The JAWS Help System, which Freedom Scientific ships as a download, was not read. Where a cell says JAWS has no command, it means none is on those pages.",
      "The web browsing tables on the JAWS Hotkeys page have one keystroke column that uses [[Insert]]. Only the Desktop and Laptop Keystrokes tables give both layouts, so some cells here have no laptop variant.",
      "Navigation Quick Keys work while the Virtual Cursor is active. In Forms Mode the same keys type into the field.",
      "A few commands come from the older JAWS Keystrokes page, which is marked last revised 2013-09-12, because the current pages omit them. Those cells say so, and they are the ones most likely to have changed.",
    ],
  },
  {
    id: "narrator",
    name: "Narrator",
    shortName: "Narrator",
    vendor: "Microsoft",
    platform: "Windows 11",
    hasLayouts: false,
    versionChecked: "Narrator in Windows 11",
    versionNote:
      "Microsoft's guide gives no Narrator version number. It has a Windows 11 tab and a Windows 10 tab, and this page uses the Windows 11 tab.",
    modifier: {
      label: "Narrator",
      explanation: "The Narrator key. By default both [[Caps Lock]] and [[Insert]] are Narrator keys.",
      source: "narrator-commands",
    },
    primaryDocuments: ["narrator-commands", "narrator-scan", "narrator-basics", "narrator-navigation", "narrator-touch", "narrator-intro"],
    notes: [
      "Narrator has a Standard and a Legacy keyboard layout. This page lists the Standard layout only.",
      "Single key navigation works when scan mode is on. Microsoft says scan mode turns on automatically in Microsoft Edge, Google Chrome and Firefox.",
      "In commands that use the plus or minus sign, Microsoft means the physical key, with no [[Shift]].",
    ],
  },
  {
    id: "voiceover-mac",
    name: "VoiceOver on macOS",
    shortName: "VoiceOver (Mac)",
    vendor: "Apple",
    platform: "macOS",
    hasLayouts: false,
    versionChecked: "macOS 27",
    versionNote:
      "Apple titles it the VoiceOver User Guide for macOS 27. Its version menu calls the release macOS 27 Golden Gate, the newest entry on the day of the check. The cells follow the US English edition (support.apple.com/guide/voiceover with no country prefix); other language editions can differ in a row.",
    modifier: {
      label: "VO",
      explanation:
        "The VoiceOver modifier. By default it is [[Control]] and [[Option]] pressed together, or [[Caps Lock]] alone. Apple writes commands with hyphens (VO-Command-H); this page uses plus signs.",
      source: "vomac-general",
    },
    primaryDocuments: [
      "vomac-general",
      "vomac-navigation",
      "vomac-search",
      "vomac-interaction",
      "vomac-text",
      "vomac-web",
      "vomac-orientation",
      "vomac-quicknav",
      "vomac-rotor",
      "vomac-gesturesrotor",
      "vomac-trackpad",
    ],
    notes: [
      "By default a function key in a VoiceOver command also needs the [[Fn]] key, which is why those commands are written with [[Fn]].",
      "Apple's guide gives two single-key Quick Nav examples ([[1]] for a level 1 heading, [[B]] for a button) and does not print the full default list, so this page does not either.",
      "Trackpad gestures work only after you turn them on: hold the VoiceOver modifier and rotate two fingers clockwise on the trackpad.",
    ],
  },
  {
    id: "voiceover-ios",
    name: "VoiceOver on iOS and iPadOS",
    shortName: "VoiceOver (iOS)",
    vendor: "Apple",
    platform: "iPhone and iPad",
    hasLayouts: false,
    versionChecked: "iOS 27 and iPadOS 27",
    versionNote:
      "The iPhone User Guide pages read were the iOS 27 versions. Every line used from them was then looked for in the iPad User Guide (iPadOS 27). All were there except the Accessibility Shortcut button and the Home screen gesture, and those cells give the iPhone and the iPad wording separately.",
    modifier: {
      label: "VO",
      explanation:
        "With an external keyboard, the VoiceOver modifier is [[Caps Lock]] or [[Control]] and [[Option]] together, whichever you choose in Settings.",
      source: "voios-keyboard",
    },
    primaryDocuments: [
      "voios-gestures",
      "voios-rotor",
      "voios-keyboard",
      "voios-onoff",
      "voios-operate",
      "voios-apps",
      "voios-typing",
      "voios-settings",
      "voios-shortcut",
      "voipad-gestures",
      "voipad-operate",
      "voipad-shortcut",
    ],
    notes: [
      "Gestures come first in each cell. Keyboard commands are for an Apple external keyboard and are marked as such.",
      "The rotor settings on offer depend on what you are doing, so a setting named here may need adding under Settings, Accessibility, VoiceOver, Rotor.",
    ],
  },
  {
    id: "talkback",
    name: "TalkBack on Android",
    shortName: "TalkBack",
    vendor: "Google",
    platform: "Android",
    hasLayouts: false,
    versionChecked: "TalkBack 9.1 and later (16.2 for the Enhanced keymap)",
    versionNote:
      "Android Accessibility Help states no single current version. Its gesture tables are for TalkBack 9.1 and up, and its keyboard page says the Enhanced keymap is on by default the first time TalkBack 16.2 or later is turned on.",
    modifier: {
      label: "TalkBack",
      explanation:
        "The TalkBack key on an external keyboard. In the Enhanced keymap it is the Action key: the [[Windows]] key on a Windows keyboard or [[Command]] on a Mac keyboard. In the Default keymap it is [[Alt]] or the Action key.",
      source: "talkback-keyboard",
    },
    primaryDocuments: [
      "talkback-gestures",
      "talkback-menu",
      "talkback-navigate",
      "talkback-keyboard",
      "talkback-chrome",
      "talkback-start",
      "talkback-on",
      "talkback-off",
      "talkback-settings",
    ],
    notes: [
      "Google says multi-finger gestures are available on updated Android R, on Pixel 3, and on other manufacturers' devices such as Samsung Galaxy. Cells mark the gestures that need them.",
      "Keyboard commands here are from the Enhanced keymap unless a cell says Default keymap. Most single key commands also need Browse mode, which you turn on by pressing the TalkBack key twice.",
      "Google's pages disagree on one gesture: the gestures table gives a three-finger swipe down or up for the next or previous reading control, while Navigate your device with TalkBack gives a three-finger swipe right or left.",
      "Google says setup depends on the device manufacturer, the Android version and the TalkBack version.",
    ],
  },
]

// ---------------------------------------------------------------------------
// Rows and cells
// ---------------------------------------------------------------------------

export type CommandCategoryId =
  | "start"
  | "reading"
  | "structure"
  | "lists"
  | "tables"
  | "forms"
  | "finding"
  | "settings"
  | "touch"

export const commandCategories: { id: CommandCategoryId; label: string; description: string }[] = [
  { id: "start", label: "Starting and stopping", description: "Turn the screen reader on and off, and silence it." },
  { id: "reading", label: "Reading", description: "Move through content and hear where you are." },
  { id: "structure", label: "Navigating by structure", description: "Jump to the next heading, landmark, link, control, list, table or image." },
  { id: "lists", label: "Lists of elements", description: "Open a list of the headings, links, form fields or landmarks on the page." },
  { id: "tables", label: "Tables", description: "Move between cells and hear headers." },
  { id: "forms", label: "Forms and modes", description: "Switch between reading and typing, and operate controls." },
  { id: "finding", label: "Finding text", description: "Search the page for a word." },
  { id: "settings", label: "Settings useful when testing", description: "Speech rate, speech shown as text, screen curtain, key pass-through and help." },
  { id: "touch", label: "Touch", description: "Gestures on a phone, tablet, touchscreen or trackpad." },
]

/** One way of doing the task. A cell can hold several. */
export interface CommandLine {
  /** Short visible label, such as Next, Previous or Current. May mark keys as [[notation]]. */
  label?: string
  /** Key notation that is the same on every layout. */
  keys?: string
  /** Key notation for the desktop layout, when the vendor documents two layouts. */
  desktop?: string
  /** Key notation for the laptop layout. */
  laptop?: string
  /** A touch or trackpad gesture, in words. */
  gesture?: string
  /** A menu path or other instruction, in words. May mark keys as [[notation]]. */
  steps?: string
  /** The mode, setting or device the command depends on. */
  when?: string
}

export type CellStatus =
  /** The vendor documents a command for this task. */
  | "documented"
  /** The vendor documents no command for this task; lines give the nearest documented way. */
  | "no-direct-equivalent"
  /** The vendor document checked lists nothing for this task. */
  | "not-listed"
  /** The task does not exist on this platform. */
  | "not-applicable"

export const cellStatusLabels: Record<Exclude<CellStatus, "documented">, string> = {
  "no-direct-equivalent": "No direct equivalent",
  "not-listed": "Not listed by the vendor",
  "not-applicable": "Does not apply",
}

export interface CommandCell {
  status: CellStatus
  lines: CommandLine[]
  /** Extra context, or the reason for a gap. May mark keys as [[notation]]. */
  note?: string
  /** The vendor documents the cell was read from. */
  sources: VendorDocumentId[]
}

export interface CommandRow {
  id: string
  category: CommandCategoryId
  task: string
  /** Extra words the search box should match. */
  keywords: string[]
  cells: Record<ScreenReaderId, CommandCell>
}

// ---------------------------------------------------------------------------
// Authoring helpers
// ---------------------------------------------------------------------------

type LineOptions = Pick<CommandLine, "label" | "when">
type Sources = VendorDocumentId | VendorDocumentId[]

const list = (sources: Sources): VendorDocumentId[] => (Array.isArray(sources) ? sources : [sources])

/** Keys that are the same on every layout. */
const k = (keys: string, options: LineOptions = {}): CommandLine => ({ ...options, keys })
/** Keys that differ between the desktop and laptop layouts. */
const dl = (desktop: string, laptop: string, options: LineOptions = {}): CommandLine => ({ ...options, desktop, laptop })
/** A touch or trackpad gesture. */
const g = (gesture: string, options: LineOptions = {}): CommandLine => ({ ...options, gesture })
/** A menu path or instruction. */
const s = (steps: string, options: LineOptions = {}): CommandLine => ({ ...options, steps })
/** Next and previous as two labelled lines. */
const pair = (next: string, previous: string, when?: string): CommandLine[] => [
  k(next, when ? { label: "Next", when } : { label: "Next" }),
  k(previous, when ? { label: "Previous", when } : { label: "Previous" }),
]

const cell = (sources: Sources, lines: CommandLine[], note?: string): CommandCell => ({
  status: "documented",
  lines,
  ...(note ? { note } : {}),
  sources: list(sources),
})
/** No command for this task; lines hold the nearest documented way. */
const nearest = (sources: Sources, lines: CommandLine[], note: string): CommandCell => ({
  status: "no-direct-equivalent",
  lines,
  note,
  sources: list(sources),
})
/** The vendor document lists nothing for this task. */
const notListed = (sources: Sources, note: string): CommandCell => ({
  status: "not-listed",
  lines: [],
  note,
  sources: list(sources),
})
const notApplicable = (sources: Sources, note: string): CommandCell => ({
  status: "not-applicable",
  lines: [],
  note,
  sources: list(sources),
})

// Conditions that repeat.
const BROWSE = "Browse mode"
const VIRTUAL = "Virtual Cursor active"
const SCAN = "Scan mode on"
const REVIEW = "Review cursor"
const MAC_TEXT = "While interacting with text"
const MAC_SINGLE = "Single-key Quick Nav on"
const MAC_ARROW = "Arrow-key Quick Nav on"
const MAC_TRACKPAD = "Trackpad gestures turned on"
const IOS_KEYS = "External keyboard"
const IOS_QUICK = "External keyboard, single-key Quick Nav on"
const TB_MULTI = "Devices with multi-finger gestures"
const TB_KEYS = "External keyboard, Enhanced keymap"
const TB_BROWSE = "External keyboard, Enhanced keymap, Browse mode on"
const TB_DEFAULT = "External keyboard, Default keymap"
const TB_CHROME = "In Chrome, after adding it under Customize reading controls"

const OLD_JAWS_PAGE = "the older JAWS Keystrokes page, last revised 2013-09-12"
const OUTSIDE_WEB = "Outside web pages"
const IPHONE_SHORTCUT = "iPhone, with the Accessibility Shortcut set to VoiceOver"
const IPAD_SHORTCUT = "iPad, with the Accessibility Shortcut set to VoiceOver"

const DESKTOP_ONLY_NOTE = "A desktop screen reader has no Home screen."
const IOS_NO_TABLE = "Apple's VoiceOver gesture list for iPhone has no table gestures."

// ---------------------------------------------------------------------------
// The rows
// ---------------------------------------------------------------------------

export const commandRows: CommandRow[] = [
  // ── Starting and stopping ────────────────────────────────────────────────
  {
    id: "turn-on",
    category: "start",
    task: "Turn the screen reader on",
    keywords: ["start", "launch", "enable", "open"],
    cells: {
      nvda: cell(
        "nvda-commands",
        [k("Ctrl+Alt+N", { when: "If the desktop shortcut was created when NVDA was installed" })],
        "The same keys restart NVDA when it is already running.",
      ),
      jaws: nearest(
        ["jaws-hotkeys", "jaws-start-lesson"],
        [
          k("Windows+R {then type JAWS and its version number with no spaces} > Enter", { label: "From the Run dialog" }),
          k("Ctrl+Alt+J", { when: "Only after you assign it as the shortcut key of the JAWS desktop icon" }),
        ],
        "The JAWS Hotkeys page lists no start keystroke. Both ways here come from a Freedom Scientific trainer lesson dated February 2015 and written for JAWS 16, whose example is to type JAWS16.",
      ),
      narrator: cell(["narrator-commands", "narrator-intro"], [k("Windows+Ctrl+Enter")]),
      "voiceover-mac": cell(
        ["vomac-general", "vomac-onoff"],
        [
          k("Command+F5"),
          s("Hold [[Command]] and quickly press Touch ID three times", { when: "Mac or Magic Keyboard with Touch ID" }),
        ],
      ),
      "voiceover-ios": cell(
        ["voios-onoff", "voios-shortcut", "voipad-onoff", "voipad-shortcut"],
        [
          s("Settings, Accessibility, VoiceOver"),
          s("Triple-click the side button or the Home button", { when: IPHONE_SHORTCUT }),
          s("Triple-click the top button or the Home button", { when: IPAD_SHORTCUT }),
          s("Ask Siri to turn on VoiceOver"),
        ],
      ),
      talkback: cell(
        "talkback-on",
        [
          s("Hold both volume buttons for a few seconds", { when: "TalkBack shortcut turned on" }),
          s("Settings, Accessibility, TalkBack, Use TalkBack"),
          k("Action+Alt+T", { when: "External keyboard; Google says the device must run the latest version of Android 16" }),
        ],
      ),
    },
  },
  {
    id: "turn-off",
    category: "start",
    task: "Turn the screen reader off",
    keywords: ["quit", "exit", "stop", "close", "shut down", "disable"],
    cells: {
      nvda: cell("nvda-guide", [k("NVDA+Q > Enter")]),
      jaws: cell("jaws-hotkeys", [dl("Insert+F4", "Caps Lock+F4")]),
      narrator: cell("narrator-commands", [k("Windows+Ctrl+Enter"), k("Narrator+Escape", { label: "Exit Narrator" })]),
      "voiceover-mac": cell(["vomac-general", "vomac-onoff"], [k("Command+F5")]),
      "voiceover-ios": cell(
        ["voios-onoff", "voios-shortcut", "voipad-onoff", "voipad-shortcut"],
        [
          s("Settings, Accessibility, VoiceOver"),
          s("Triple-click the side button or the Home button", { when: IPHONE_SHORTCUT }),
          s("Triple-click the top button or the Home button", { when: IPAD_SHORTCUT }),
        ],
      ),
      talkback: cell(
        ["talkback-off", "talkback-on"],
        [
          s("Hold both volume keys for a few seconds", { when: "TalkBack shortcut turned on" }),
          s("Say: Hey Google, turn off TalkBack"),
          k("Action+Alt+T", { when: "External keyboard; Google says the device must run the latest version of Android 16" }),
        ],
      ),
    },
  },
  {
    id: "stop-speech",
    category: "start",
    task: "Stop speech",
    keywords: ["silence", "interrupt", "quiet", "shut up"],
    cells: {
      nvda: cell("nvda-commands", [k("Ctrl")]),
      jaws: cell("jaws-hotkeys", [k("Ctrl")]),
      narrator: cell("narrator-commands", [k("Ctrl")]),
      "voiceover-mac": cell("vomac-onoff", [k("Control")], "Apple describes this as pausing speech. Press [[Control]] again to resume."),
      "voiceover-ios": cell(["voios-gestures", "voios-keyboard"], [g("Two-finger tap"), k("Control", { when: IOS_KEYS })]),
      talkback: cell(
        ["talkback-gestures", "talkback-navigate", "talkback-keyboard"],
        [
          g("2-finger tap", { when: TB_MULTI }),
          g("Touch the screen", { when: "While TalkBack reads continuously" }),
          k("Ctrl", { when: "External keyboard, TalkBack 16.2 and later" }),
        ],
      ),
    },
  },
  {
    id: "pause-speech",
    category: "start",
    task: "Pause and resume speech",
    keywords: ["pause", "resume", "continue"],
    cells: {
      nvda: cell("nvda-commands", [k("Shift")], "Press [[Shift]] again to carry on from the same place, if the synthesizer supports pausing."),
      jaws: notListed(
        "jaws-hotkeys",
        "The JAWS Hotkeys page lists Interrupt Speech ([[Ctrl]]) and no pause command. During Say All, [[Left Arrow]] rewinds and [[Right Arrow]] fast forwards.",
      ),
      narrator: notListed("narrator-commands", "Appendix B lists Stop reading ([[Ctrl]]) and no pause command."),
      "voiceover-mac": cell("vomac-onoff", [k("Control")], "Press [[Control]] again to resume."),
      "voiceover-ios": cell(["voios-gestures", "voios-keyboard"], [g("Two-finger tap"), k("Control", { when: IOS_KEYS })]),
      talkback: cell("talkback-gestures", [g("2-finger tap", { when: TB_MULTI })]),
    },
  },

  // ── Reading ──────────────────────────────────────────────────────────────
  {
    id: "next-item",
    category: "reading",
    task: "Move to the next and previous item",
    keywords: ["next", "previous", "forward", "back", "line", "element", "arrow"],
    cells: {
      nvda: cell(
        "nvda-guide",
        [k("Down Arrow", { label: "Next line", when: BROWSE }), k("Up Arrow", { label: "Previous line", when: BROWSE })],
        "Browse mode lays the page out as a flat document that you read with the cursor keys.",
      ),
      jaws: cell("jaws-hotkeys", [dl("Down Arrow", "Caps Lock+O", { label: "Next line" }), dl("Up Arrow", "Caps Lock+U", { label: "Previous line" })]),
      narrator: cell(
        ["narrator-commands", "narrator-scan"],
        [...pair("Narrator+Right Arrow", "Narrator+Left Arrow"), ...pair("Down Arrow", "Up Arrow", SCAN)],
      ),
      "voiceover-mac": cell(
        ["vomac-navigation", "vomac-quicknav"],
        [...pair("VO+Right Arrow", "VO+Left Arrow"), ...pair("Right Arrow", "Left Arrow", MAC_ARROW)],
      ),
      "voiceover-ios": cell(
        ["voios-gestures", "voios-keyboard"],
        [g("Swipe right", { label: "Next" }), g("Swipe left", { label: "Previous" }), ...pair("VO+Right Arrow", "VO+Left Arrow", IOS_KEYS)],
      ),
      talkback: cell(
        ["talkback-gestures", "talkback-keyboard"],
        [
          g("Swipe right", { label: "Next" }),
          g("Swipe left", { label: "Previous" }),
          ...pair("TalkBack+Right Arrow", "TalkBack+Left Arrow", "External keyboard"),
        ],
      ),
    },
  },
  {
    id: "read-all",
    category: "reading",
    task: "Read from here to the end",
    keywords: ["say all", "read all", "continuous", "read from cursor", "read from top"],
    cells: {
      nvda: cell("nvda-commands", [dl("NVDA+Down Arrow", "NVDA+A")]),
      jaws: cell("jaws-hotkeys", [dl("Insert+Down Arrow", "Caps Lock+A")]),
      narrator: cell("narrator-commands", [
        k("Narrator+R", { label: "From the cursor" }),
        k("Ctrl+Narrator+R | Narrator+Down Arrow", { label: "Start reading the document" }),
      ]),
      "voiceover-mac": cell(
        ["vomac-web", "vomac-readtext"],
        [k("VO+A")],
        "On a web page this reads from the current location to the end. [[VO+B]] reads from the top of the page to the current location.",
      ),
      "voiceover-ios": cell(
        ["voios-gestures", "voios-keyboard"],
        [
          g("Two-finger swipe down", { label: "From the selected item" }),
          g("Two-finger swipe up", { label: "From the top" }),
          k("VO+A", { label: "From the current position", when: IOS_KEYS }),
          k("VO+B", { label: "From the top", when: IOS_KEYS }),
        ],
      ),
      talkback: cell(
        ["talkback-gestures", "talkback-menu", "talkback-keyboard"],
        [
          g("2-finger triple tap", { label: "From the next item", when: TB_MULTI }),
          s("TalkBack menu, Read from focused item"),
          k("TalkBack+Ctrl+R", { label: "From the focused item", when: TB_KEYS }),
          k("TalkBack+Ctrl+Shift+R", { label: "From the top", when: TB_KEYS }),
        ],
      ),
    },
  },
  {
    id: "read-line",
    category: "reading",
    task: "Read by line",
    keywords: ["current line", "next line", "previous line", "say line"],
    cells: {
      nvda: cell("nvda-commands", [dl("NVDA+Up Arrow", "NVDA+L", { label: "Current" })], "[[Down Arrow]] and [[Up Arrow]] move to the next and previous line."),
      jaws: cell("jaws-hotkeys", [
        dl("Insert+Up Arrow", "Caps Lock+I", { label: "Current" }),
        dl("Down Arrow", "Caps Lock+O", { label: "Next" }),
        dl("Up Arrow", "Caps Lock+U", { label: "Previous" }),
      ]),
      narrator: cell(
        ["narrator-commands", "narrator-scan"],
        [
          k("Narrator+I | Narrator+Up Arrow", { label: "Current" }),
          k("Narrator+O", { label: "Next" }),
          k("Narrator+U", { label: "Previous" }),
          ...pair("Ctrl+Down Arrow", "Ctrl+Up Arrow", SCAN),
        ],
      ),
      "voiceover-mac": cell("vomac-text", [
        k("VO+L", { label: "Current", when: MAC_TEXT }),
        k("VO+Down Arrow", { label: "Next", when: MAC_TEXT }),
        k("VO+Up Arrow", { label: "Previous", when: MAC_TEXT }),
      ]),
      "voiceover-ios": cell(
        "voios-typing",
        [g("Use the rotor to choose line, then swipe up or down", { when: "In a text field" })],
        "Apple documents this for moving the insertion point while editing.",
      ),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [g("Choose the Lines reading control, then swipe down for the next line or up for the previous"), ...pair("Down Arrow", "Up Arrow", TB_BROWSE)],
      ),
    },
  },
  {
    id: "read-word",
    category: "reading",
    task: "Read by word",
    keywords: ["current word", "next word", "previous word", "say word", "spell"],
    cells: {
      nvda: cell("nvda-commands", [
        dl("Num Pad 5", "NVDA+Ctrl+Period", { label: "Current", when: REVIEW }),
        dl("Num Pad 6", "NVDA+Ctrl+Right Arrow", { label: "Next", when: REVIEW }),
        dl("Num Pad 4", "NVDA+Ctrl+Left Arrow", { label: "Previous", when: REVIEW }),
      ]),
      jaws: cell("jaws-hotkeys", [
        dl("Insert+Num Pad 5", "Caps Lock+K", { label: "Current" }),
        dl("Insert+Right Arrow", "Caps Lock+L", { label: "Next" }),
        dl("Insert+Left Arrow", "Caps Lock+J", { label: "Previous" }),
      ]),
      narrator: cell(
        ["narrator-commands", "narrator-scan"],
        [
          k("Narrator+K | Ctrl+Narrator+Num Pad 5", { label: "Current" }),
          k("Narrator+L | Ctrl+Narrator+Right Arrow", { label: "Next" }),
          k("Narrator+J | Ctrl+Narrator+Left Arrow", { label: "Previous" }),
          ...pair("Ctrl+Right Arrow", "Ctrl+Left Arrow", SCAN),
        ],
      ),
      "voiceover-mac": cell("vomac-text", [
        k("VO+W", { label: "Current", when: MAC_TEXT }),
        k("VO+Right Arrow", { label: "Next", when: MAC_TEXT }),
        k("VO+Left Arrow", { label: "Previous", when: MAC_TEXT }),
      ]),
      "voiceover-ios": cell(
        "voios-typing",
        [g("Use the rotor to choose word, then swipe up or down", { when: "In a text field" })],
        "Apple documents this for moving the insertion point while editing.",
      ),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [g("Choose the Words reading control, then swipe down for the next word or up for the previous"), ...pair("Ctrl+Right Arrow", "Ctrl+Left Arrow", TB_BROWSE)],
      ),
    },
  },
  {
    id: "read-character",
    category: "reading",
    task: "Read by character",
    keywords: ["current character", "letter", "spell", "say character"],
    cells: {
      nvda: cell("nvda-commands", [
        dl("Num Pad 2", "NVDA+Period", { label: "Current", when: REVIEW }),
        dl("Num Pad 3", "NVDA+Right Arrow", { label: "Next", when: REVIEW }),
        dl("Num Pad 1", "NVDA+Left Arrow", { label: "Previous", when: REVIEW }),
      ]),
      jaws: cell("jaws-hotkeys", [
        dl("Num Pad 5", "Caps Lock+Comma", { label: "Current" }),
        dl("Right Arrow", "Caps Lock+Period", { label: "Next" }),
        dl("Left Arrow", "Caps Lock+M", { label: "Previous" }),
      ]),
      narrator: cell(
        ["narrator-commands", "narrator-scan"],
        [
          k("Narrator+Comma | Num Pad 5", { label: "Current" }),
          k("Narrator+Period", { label: "Next" }),
          k("Narrator+M", { label: "Previous" }),
          ...pair("Right Arrow", "Left Arrow", SCAN),
        ],
      ),
      "voiceover-mac": cell(
        ["vomac-text", "vomac-readtext"],
        [k("VO+C", { label: "Current", when: MAC_TEXT }), k("Right Arrow", { label: "Next", when: MAC_TEXT }), k("Left Arrow", { label: "Previous", when: MAC_TEXT })],
      ),
      "voiceover-ios": cell(
        "voios-typing",
        [g("Use the rotor to choose character, then swipe up or down", { when: "In a text field" })],
        "Apple documents this for moving the insertion point while editing.",
      ),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [g("Choose the Characters reading control, then swipe down for the next character or up for the previous"), ...pair("Right Arrow", "Left Arrow", TB_BROWSE)],
      ),
    },
  },
  {
    id: "read-title",
    category: "reading",
    task: "Read the page or window title",
    keywords: ["title", "page title", "window title", "2.4.2"],
    cells: {
      nvda: cell("nvda-commands", [k("NVDA+T")]),
      jaws: cell("jaws-hotkeys", [dl("Insert+T", "Caps Lock+T")]),
      narrator: cell("narrator-commands", [k("Narrator+T")]),
      "voiceover-mac": nearest(
        "vomac-orientation",
        [k("VO+Fn+F2", { label: "Summary of the current window" })],
        "Apple's command lists have no read-title command.",
      ),
      "voiceover-ios": notListed("voios-gestures", "Apple's VoiceOver gesture list for iPhone has no read-title gesture."),
      talkback: cell("talkback-keyboard", [k("TalkBack+R > T", { when: TB_KEYS })], "No touch gesture is listed for the window title."),
    },
  },
  {
    id: "where-am-i",
    category: "reading",
    task: "Describe the current item or focus",
    keywords: ["where am i", "focus", "current item", "report focus", "name role state"],
    cells: {
      nvda: cell("nvda-commands", [
        k("NVDA+Tab", { label: "Item with focus" }),
        dl("NVDA+Num Pad 5", "NVDA+Shift+O", { label: "Navigator object" }),
      ]),
      jaws: cell("jaws-hotkeys", [dl("Insert+Tab", "Caps Lock+Tab")], "Freedom Scientific calls this Say Window Prompt and Text."),
      narrator: cell("narrator-commands", [
        k("Narrator+Tab | Narrator+Num Pad 5", { label: "Read item" }),
        k("Narrator+0", { label: "Read item advanced" }),
      ]),
      "voiceover-mac": cell("vomac-orientation", [
        k("VO+Fn+F3", { label: "Item in the VoiceOver cursor" }),
        k("VO+Fn+F4", { label: "Item with keyboard focus" }),
      ]),
      "voiceover-ios": cell(
        "voios-gestures",
        [g("Three-finger tap")],
        "Speaks extra information, such as the position within a list or whether text is selected.",
      ),
      talkback: cell("talkback-keyboard", [k("TalkBack+R > R", { when: TB_KEYS })], "No touch gesture is listed for this."),
    },
  },

  // ── Navigating by structure ──────────────────────────────────────────────
  {
    id: "heading",
    category: "structure",
    task: "Next and previous heading",
    keywords: ["headings", "h", "outline", "1.3.1", "2.4.6"],
    cells: {
      nvda: cell("nvda-commands", pair("H", "Shift+H", BROWSE)),
      jaws: cell("jaws-hotkeys", pair("H", "Shift+H", VIRTUAL)),
      narrator: cell("narrator-scan", pair("H", "Shift+H", SCAN)),
      "voiceover-mac": cell("vomac-search", pair("VO+Command+H", "VO+Command+Shift+H")),
      "voiceover-ios": cell(
        ["voios-rotor", "voios-keyboard"],
        [g("Set the rotor to Headings, then swipe down for the next heading or up for the previous"), ...pair("H", "Shift+H", IOS_QUICK)],
      ),
      talkback: cell(
        ["talkback-menu", "talkback-navigate", "talkback-keyboard"],
        [g("Choose the Headings reading control, then swipe down for the next heading or up for the previous"), ...pair("H", "Shift+H", TB_BROWSE)],
      ),
    },
  },
  {
    id: "heading-level",
    category: "structure",
    task: "Heading at a chosen level",
    keywords: ["heading level", "h1", "h2", "h3", "level 1", "level 2"],
    cells: {
      nvda: cell("nvda-commands", pair("1~9", "Shift+1~9", BROWSE)),
      jaws: cell(
        ["jaws-hotkeys", "jaws-keystrokes"],
        pair("1~6", "Shift+1~6", VIRTUAL),
        `The [[Shift]] form for the previous heading at a level is from ${OLD_JAWS_PAGE}.`,
      ),
      narrator: cell("narrator-scan", pair("1~9", "Shift+1~9", SCAN)),
      "voiceover-mac": cell(
        ["vomac-search", "vomac-quicknav", "vomac-rotor"],
        [
          k("VO+Command+M", { label: "Next heading of the same level" }),
          k("VO+Command+Shift+M", { label: "Previous heading of the same level" }),
          k("1", { label: "Next level 1 heading", when: MAC_SINGLE }),
          k("!", { label: "Previous level 1 heading", when: MAC_SINGLE }),
        ],
        "In the rotor's Headings list, typing a number narrows the list to that level.",
      ),
      "voiceover-ios": cell(
        "voios-keyboard",
        pair("1~6", "Shift+1~6", IOS_QUICK),
        "The pages checked list no touch gesture for a single heading level.",
      ),
      talkback: cell(
        ["talkback-chrome", "talkback-keyboard"],
        [g("Choose a Heading 1 to Heading 6 reading control, then swipe down or up", { when: TB_CHROME }), ...pair("1~6", "Shift+1~6", TB_BROWSE)],
      ),
    },
  },
  {
    id: "landmark",
    category: "structure",
    task: "Next and previous landmark or region",
    keywords: ["landmarks", "regions", "main", "navigation", "banner", "1.3.1", "2.4.1"],
    cells: {
      nvda: cell("nvda-commands", pair("D", "Shift+D", BROWSE)),
      jaws: cell("jaws-hotkeys", [...pair("R", "Shift+R", VIRTUAL), k("Q", { label: "Main region", when: VIRTUAL })]),
      narrator: cell(["narrator-scan", "narrator-commands"], [...pair("D", "Shift+D", SCAN), k("Narrator+N", { label: "Main landmark" })]),
      "voiceover-mac": cell(
        ["vomac-rotor", "vomac-gesturesrotor", "vomac-landmarks"],
        [
          k("VO+Command+Left Arrow | VO+Command+Right Arrow", { label: "Turn the rotor to Landmarks" }),
          k("VO+Command+Up Arrow | VO+Command+Down Arrow", { label: "Move between landmarks" }),
          k("VO+U", { label: "Or open the rotor menu and choose Landmarks" }),
        ],
        "Apple lists Landmarks among the default web rotor settings. Its keyboard instructions for the rotor give Links, Window Spots and Characters as the examples, not Landmarks. Move to Next Section and Move to Previous Section have no default keys.",
      ),
      "voiceover-ios": cell("voios-keyboard", pair("W", "Shift+W", IOS_QUICK), "The pages checked list no touch gesture for landmarks."),
      talkback: cell(
        ["talkback-navigate", "talkback-keyboard"],
        [g("Add Landmarks to the reading controls, choose it, then swipe down or up"), ...pair("D", "Shift+D", TB_BROWSE)],
      ),
    },
  },
  {
    id: "link",
    category: "structure",
    task: "Next and previous link",
    keywords: ["links", "anchor", "visited", "unvisited", "2.4.4"],
    cells: {
      nvda: cell("nvda-commands", pair("K", "Shift+K", BROWSE)),
      jaws: cell("jaws-hotkeys", [
        ...pair("Tab", "Shift+Tab"),
        k("U", { label: "Next unvisited link", when: VIRTUAL }),
        k("V", { label: "Next visited link", when: VIRTUAL }),
      ]),
      narrator: cell("narrator-scan", pair("K", "Shift+K", SCAN)),
      "voiceover-mac": cell("vomac-search", pair("VO+Command+L", "VO+Command+Shift+L")),
      "voiceover-ios": cell(
        ["voios-apps", "voios-keyboard"],
        [g("Set the rotor to links, then swipe up or down"), ...pair("L", "Shift+L", IOS_QUICK)],
      ),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [g("Choose the Links reading control, then swipe down or up"), ...pair("K", "Shift+K", TB_BROWSE)],
      ),
    },
  },
  {
    id: "form-field",
    category: "structure",
    task: "Next and previous form field",
    keywords: ["form control", "input", "field", "control"],
    cells: {
      nvda: cell("nvda-commands", pair("F", "Shift+F", BROWSE)),
      jaws: cell("jaws-hotkeys", pair("F", "Shift+F", VIRTUAL)),
      narrator: cell("narrator-scan", pair("F", "Shift+F", SCAN)),
      "voiceover-mac": cell("vomac-search", pair("VO+Command+J", "VO+Command+Shift+J"), "Apple calls this finding the next or previous control."),
      "voiceover-ios": cell(
        ["voios-apps", "voios-keyboard"],
        [
          g("Set the rotor to form controls, then swipe up or down"),
          k("C", { label: "Next form control", when: IOS_QUICK }),
          k("R", { label: "Next text field", when: IOS_QUICK }),
        ],
        "With the keyboard, add [[Shift]] for the previous one.",
      ),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [g("Choose the Controls reading control, then swipe down or up"), ...pair("F", "Shift+F", TB_BROWSE)],
      ),
    },
  },
  {
    id: "button",
    category: "structure",
    task: "Next and previous button",
    keywords: ["buttons"],
    cells: {
      nvda: cell("nvda-commands", pair("B", "Shift+B", BROWSE)),
      jaws: cell("jaws-hotkeys", pair("B", "Shift+B", VIRTUAL)),
      narrator: cell("narrator-scan", pair("B", "Shift+B", SCAN)),
      "voiceover-mac": cell("vomac-quicknav", pair("B", "Shift+B", MAC_SINGLE), "Apple writes these as b and B."),
      "voiceover-ios": cell("voios-keyboard", pair("B", "Shift+B", IOS_QUICK)),
      talkback: cell(
        ["talkback-chrome", "talkback-keyboard"],
        [g("Choose the Buttons reading control, then swipe down or up", { when: TB_CHROME }), ...pair("B", "Shift+B", TB_BROWSE)],
      ),
    },
  },
  {
    id: "list",
    category: "structure",
    task: "Next and previous list",
    keywords: ["lists", "list item", "bullet", "ul", "ol"],
    cells: {
      nvda: cell("nvda-commands", [...pair("L", "Shift+L", BROWSE), k("I", { label: "Next list item", when: BROWSE })]),
      jaws: cell("jaws-hotkeys", [...pair("L", "Shift+L", VIRTUAL), k("I", { label: "Next item in a list", when: VIRTUAL })]),
      narrator: cell("narrator-scan", [...pair("L", "Shift+L", SCAN), k("I", { label: "Next list item", when: SCAN })]),
      "voiceover-mac": cell("vomac-search", pair("VO+Command+X", "VO+Command+Shift+X")),
      "voiceover-ios": cell("voios-keyboard", pair("X", "Shift+X", IOS_QUICK)),
      talkback: cell(
        ["talkback-chrome", "talkback-keyboard"],
        [
          g("Choose the Lists reading control, then swipe down or up", { when: TB_CHROME }),
          ...pair("L", "Shift+L", TB_BROWSE),
          k("I", { label: "Next list item", when: TB_BROWSE }),
        ],
      ),
    },
  },
  {
    id: "table",
    category: "structure",
    task: "Next and previous table",
    keywords: ["tables", "data table"],
    cells: {
      nvda: cell("nvda-commands", pair("T", "Shift+T", BROWSE)),
      jaws: cell("jaws-hotkeys", pair("T", "Shift+T", VIRTUAL)),
      narrator: cell("narrator-scan", pair("T", "Shift+T", SCAN)),
      "voiceover-mac": cell("vomac-search", pair("VO+Command+T", "VO+Command+Shift+T")),
      "voiceover-ios": cell("voios-keyboard", pair("T", "Shift+T", IOS_QUICK)),
      talkback: cell(
        ["talkback-chrome", "talkback-keyboard"],
        [g("Choose the Tables reading control, then swipe down or up", { when: TB_CHROME }), ...pair("T", "Shift+T", TB_BROWSE)],
      ),
    },
  },
  {
    id: "graphic",
    category: "structure",
    task: "Next and previous graphic or image",
    keywords: ["images", "graphics", "img", "picture", "alt text", "1.1.1"],
    cells: {
      nvda: cell("nvda-commands", pair("G", "Shift+G", BROWSE)),
      jaws: cell("jaws-hotkeys", pair("G", "Shift+G", VIRTUAL)),
      narrator: cell("narrator-scan", pair("G", "Shift+G", SCAN)),
      "voiceover-mac": cell("vomac-search", pair("VO+Command+G", "VO+Command+Shift+G")),
      "voiceover-ios": cell("voios-keyboard", pair("I", "Shift+I", IOS_QUICK)),
      talkback: cell(
        ["talkback-chrome", "talkback-keyboard"],
        [g("Choose the Images and videos reading control, then swipe down or up", { when: TB_CHROME }), ...pair("G", "Shift+G", TB_BROWSE)],
      ),
    },
  },
  {
    id: "control-types",
    category: "structure",
    task: "Next edit field, checkbox, radio button or combo box",
    keywords: ["edit box", "text field", "checkbox", "check box", "radio", "combo box", "select", "dropdown"],
    cells: {
      nvda: cell(
        "nvda-commands",
        [
          k("E", { label: "Edit field", when: BROWSE }),
          k("X", { label: "Checkbox", when: BROWSE }),
          k("R", { label: "Radio button", when: BROWSE }),
          k("C", { label: "Combo box", when: BROWSE }),
        ],
        "Add [[Shift]] for the previous one.",
      ),
      jaws: cell(
        "jaws-hotkeys",
        [
          k("E", { label: "Edit box", when: VIRTUAL }),
          k("X", { label: "Check box", when: VIRTUAL }),
          k("A", { label: "Radio button", when: VIRTUAL }),
          k("C", { label: "Combo box, list box or tree view", when: VIRTUAL }),
        ],
        "Add [[Shift]] for the previous one.",
      ),
      narrator: cell(
        "narrator-scan",
        [
          k("E", { label: "Edit box", when: SCAN }),
          k("X", { label: "Checkbox", when: SCAN }),
          k("R", { label: "Radio button", when: SCAN }),
          k("C", { label: "Combo box", when: SCAN }),
        ],
        "Add [[Shift]] for the previous one.",
      ),
      "voiceover-mac": nearest(
        "vomac-search",
        [k("VO+Command+J", { label: "Next control of any type" })],
        "Apple's command lists have no command for each control type.",
      ),
      "voiceover-ios": cell(
        "voios-keyboard",
        [k("R", { label: "Text field", when: IOS_QUICK })],
        "Apple's single-key list has a key for text fields and none for checkboxes, radio buttons or combo boxes.",
      ),
      talkback: cell(
        ["talkback-chrome", "talkback-keyboard"],
        [
          g("Choose the Edit fields, Checkboxes or Combo boxes reading control, then swipe down or up", { when: TB_CHROME }),
          k("E", { label: "Edit field", when: TB_BROWSE }),
          k("X", { label: "Checkbox", when: TB_BROWSE }),
          k("R", { label: "Radio button", when: TB_BROWSE }),
          k("C", { label: "Combo box", when: TB_BROWSE }),
        ],
        "With the keyboard, add [[Shift]] for the previous one.",
      ),
    },
  },

  // ── Lists of elements ────────────────────────────────────────────────────
  {
    id: "headings-list",
    category: "lists",
    task: "List the headings",
    keywords: ["headings list", "outline", "elements list", "rotor"],
    cells: {
      nvda: cell(["nvda-commands", "nvda-guide"], [k("NVDA+F7", { when: BROWSE })], "Opens the Elements List. Choose Headings with the radio buttons."),
      jaws: cell("jaws-hotkeys", [k("Insert+F6")]),
      narrator: cell(["narrator-commands", "narrator-navigation"], [k("Narrator+F6")]),
      "voiceover-mac": cell(
        "vomac-rotor",
        [k("VO+U")],
        "Opens the rotor. Press [[Left Arrow]] or [[Right Arrow]] until you hear Headings. Typing a number narrows the list to that level.",
      ),
      "voiceover-ios": nearest(
        ["voios-gestures", "voios-keyboard"],
        [g("Two-finger triple tap", { label: "Item Chooser" }), k("VO+I", { label: "Item Chooser", when: IOS_KEYS })],
        "The Item Chooser lists the items on the screen, not the headings alone.",
      ),
      talkback: cell("talkback-keyboard", [k("TalkBack+Ctrl+H", { when: TB_KEYS })], "No touch gesture is listed for a headings list."),
    },
  },
  {
    id: "links-list",
    category: "lists",
    task: "List the links",
    keywords: ["links list", "elements list", "rotor"],
    cells: {
      nvda: cell(["nvda-commands", "nvda-guide"], [k("NVDA+F7", { when: BROWSE })], "Opens the Elements List. Choose Links with the radio buttons."),
      jaws: cell("jaws-hotkeys", [k("Insert+F7")]),
      narrator: cell(["narrator-commands", "narrator-navigation"], [k("Narrator+F7")]),
      "voiceover-mac": cell("vomac-rotor", [k("VO+U")], "Opens the rotor. Press [[Left Arrow]] or [[Right Arrow]] until you hear Links."),
      "voiceover-ios": nearest(
        ["voios-gestures", "voios-keyboard"],
        [g("Two-finger triple tap", { label: "Item Chooser" }), k("VO+I", { label: "Item Chooser", when: IOS_KEYS })],
        "The Item Chooser lists the items on the screen, not the links alone.",
      ),
      talkback: cell(
        ["talkback-keyboard", "talkback-menu"],
        [k("TalkBack+Ctrl+K", { when: TB_KEYS })],
        "No touch gesture is listed for a links list. Google says the TalkBack menu may offer a Links option depending on where focus is, and does not say what it lists.",
      ),
    },
  },
  {
    id: "form-fields-list",
    category: "lists",
    task: "List the form fields",
    keywords: ["form fields list", "forms list", "controls"],
    cells: {
      nvda: cell(["nvda-commands", "nvda-guide"], [k("NVDA+F7", { when: BROWSE })], "Opens the Elements List. Choose Form fields with the radio buttons."),
      jaws: cell("jaws-hotkeys", [k("Insert+F5")]),
      narrator: notListed("narrator-commands", "Appendix B lists commands for a list of links, headings and landmarks, and none for form fields."),
      "voiceover-mac": cell(
        ["vomac-rotor", "vomac-gesturesrotor"],
        [k("VO+U")],
        "Opens the rotor. Press [[Left Arrow]] or [[Right Arrow]] until you hear Form Controls, which Apple names among the default web rotor settings.",
      ),
      "voiceover-ios": nearest(
        ["voios-gestures", "voios-keyboard"],
        [g("Two-finger triple tap", { label: "Item Chooser" }), k("VO+I", { label: "Item Chooser", when: IOS_KEYS })],
        "The Item Chooser lists the items on the screen, not the form fields alone.",
      ),
      talkback: cell("talkback-keyboard", [k("TalkBack+Ctrl+F", { when: TB_KEYS })], "No touch gesture is listed for a forms list."),
    },
  },
  {
    id: "landmarks-list",
    category: "lists",
    task: "List the landmarks or regions",
    keywords: ["landmarks list", "regions list"],
    cells: {
      nvda: cell(["nvda-commands", "nvda-guide"], [k("NVDA+F7", { when: BROWSE })], "Opens the Elements List. Choose Landmarks with the radio buttons."),
      jaws: cell(
        ["jaws-hotkeys", "jaws-keystrokes"],
        [k("Ctrl+Insert+R")],
        `The JAWS Hotkeys page says holding [[Ctrl+Insert]] with a starred quick key lists those elements, and [[R]] (region) is starred. The same key is listed as Region List on ${OLD_JAWS_PAGE}.`,
      ),
      narrator: cell(["narrator-commands", "narrator-navigation"], [k("Narrator+F5")]),
      "voiceover-mac": cell(
        ["vomac-rotor", "vomac-landmarks", "vomac-gesturesrotor"],
        [k("VO+U")],
        "Opens the rotor. Press [[Left Arrow]] or [[Right Arrow]] until you hear Landmarks, which Apple names among the default web rotor settings.",
      ),
      "voiceover-ios": nearest(
        ["voios-gestures", "voios-keyboard"],
        [g("Two-finger triple tap", { label: "Item Chooser" }), k("VO+I", { label: "Item Chooser", when: IOS_KEYS })],
        "The Item Chooser lists the items on the screen, not the landmarks alone.",
      ),
      talkback: cell("talkback-keyboard", [k("TalkBack+Ctrl+D", { when: TB_KEYS })], "No touch gesture is listed for a landmarks list."),
    },
  },
  {
    id: "elements-list",
    category: "lists",
    task: "Open the elements list, rotor or item chooser",
    keywords: ["elements list", "rotor", "item chooser", "virtual html features", "views"],
    cells: {
      nvda: cell("nvda-commands", [k("NVDA+F7", { label: "Elements List", when: BROWSE })]),
      jaws: cell("jaws-hotkeys", [k("Insert+F3", { label: "Virtual HTML Features" })]),
      narrator: cell(
        ["narrator-navigation", "narrator-commands"],
        [
          k("Narrator+F7", { label: "List of links" }),
          k("Narrator+F6", { label: "List of headings" }),
          k("Narrator+F5", { label: "List of landmarks" }),
          k("Narrator+Page Up | Narrator+Page Down", { label: "Change view" }),
          k("Narrator+Left Arrow | Narrator+Right Arrow", { label: "Move by that view" }),
        ],
        "Narrator has three separate lists and no single elements list. Its views (headings, links, form fields, tables, landmarks and others) set what the move commands step through.",
      ),
      "voiceover-mac": cell(["vomac-rotor", "vomac-navigation"], [k("VO+U", { label: "Rotor" }), k("VO+I", { label: "Item Chooser" })]),
      "voiceover-ios": cell(
        ["voios-gestures", "voios-keyboard"],
        [
          g("Rotate two fingers on the screen", { label: "Rotor" }),
          g("Two-finger triple tap", { label: "Item Chooser" }),
          k("VO+I", { label: "Item Chooser", when: IOS_KEYS }),
        ],
      ),
      talkback: nearest(
        ["talkback-gestures", "talkback-keyboard"],
        [g("Swipe up then down, or down then up", { label: "Change the reading control" })],
        "TalkBack has no single elements list. With a keyboard, the Enhanced keymap has separate lists for headings, links, forms, landmarks and tables.",
      ),
    },
  },

  // ── Tables ───────────────────────────────────────────────────────────────
  {
    id: "table-row",
    category: "tables",
    task: "Next and previous cell in the row",
    keywords: ["table cell", "column", "right", "left", "1.3.1"],
    cells: {
      nvda: cell("nvda-commands", pair("Ctrl+Alt+Right Arrow", "Ctrl+Alt+Left Arrow")),
      jaws: cell(
        ["jaws-hotkeys", "jaws-keystrokes"],
        pair("Alt+Ctrl+Right Arrow", "Alt+Ctrl+Left Arrow"),
        `For the laptop layout, ${OLD_JAWS_PAGE}, also lists [[Alt+Shift+Period]] and [[Alt+Shift+M]].`,
      ),
      narrator: cell("narrator-commands", pair("Ctrl+Alt+Right Arrow", "Ctrl+Alt+Left Arrow")),
      "voiceover-mac": cell(
        ["vomac-webtables", "vomac-web"],
        [
          k("VO+Command+Y", { label: "Next column", when: "Web page table with grouping off" }),
          k("VO+Command+Shift+Y", { label: "Previous column", when: "Web page table with grouping off" }),
        ],
      ),
      "voiceover-ios": notListed("voios-gestures", IOS_NO_TABLE),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [g("Choose the Columns reading control, then swipe right for the next column or left for the previous"), ...pair("Alt+Ctrl+Right Arrow", "Alt+Ctrl+Left Arrow", TB_BROWSE)],
      ),
    },
  },
  {
    id: "table-column",
    category: "tables",
    task: "Next and previous cell in the column",
    keywords: ["table cell", "row", "up", "down"],
    cells: {
      nvda: cell("nvda-commands", pair("Ctrl+Alt+Down Arrow", "Ctrl+Alt+Up Arrow")),
      jaws: cell(
        ["jaws-hotkeys", "jaws-keystrokes"],
        pair("Alt+Ctrl+Down Arrow", "Alt+Ctrl+Up Arrow"),
        `For the laptop layout, ${OLD_JAWS_PAGE}, also lists [[Alt+Shift+N]] and [[Alt+Shift+Y]].`,
      ),
      narrator: cell("narrator-commands", pair("Ctrl+Alt+Down Arrow", "Ctrl+Alt+Up Arrow")),
      "voiceover-mac": cell(
        ["vomac-tables", "vomac-webtables"],
        pair("Down Arrow", "Up Arrow"),
        "Apple gives no condition for these keys. Its web tables page says you do not need to interact with a table while grouping is on, and that you must when grouping is off.",
      ),
      "voiceover-ios": notListed("voios-gestures", IOS_NO_TABLE),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [g("Choose the Rows reading control, then swipe down for the next row or up for the previous"), ...pair("Alt+Ctrl+Down Arrow", "Alt+Ctrl+Up Arrow", TB_BROWSE)],
      ),
    },
  },
  {
    id: "table-headers",
    category: "tables",
    task: "Read the column header and row header",
    keywords: ["th", "header cell", "column header", "row header", "scope"],
    cells: {
      nvda: nearest(
        "nvda-guide",
        [s("NVDA Settings, Document Formatting, Row/column headers")],
        "No command is listed. With that option on, NVDA announces headers as you move between cells; the User Guide describes this for Word and Excel tables.",
      ),
      jaws: nearest(
        ["jaws-surfsup-tables", "jaws-keystrokes", "jaws-hotkeys"],
        [
          k("Insert+Space > T > Num Pad 5", { label: "Read the current cell, with its headers" }),
          dl("Ctrl+Alt+Num Pad 5", "Alt+Shift+Comma", { label: "Read the current cell, older page" }),
          dl("Insert+V", "Caps Lock+V", { label: "Quick Settings, then Table Titles, to choose which headers are read" }),
        ],
        `No key reads a header on its own in the pages read. Surf's Up says that reading the current cell speaks the column header and the row header when the table marks them up. The second line is from ${OLD_JAWS_PAGE}.`,
      ),
      narrator: cell("narrator-commands", [
        k("Ctrl+Shift+Alt+Up Arrow", { label: "Column header" }),
        k("Ctrl+Shift+Alt+Left Arrow", { label: "Row header" }),
      ]),
      "voiceover-mac": cell(["vomac-interaction", "vomac-tables"], [k("VO+C", { label: "Column header" }), k("VO+R", { label: "Row header" })]),
      "voiceover-ios": notListed("voios-gestures", IOS_NO_TABLE),
      talkback: cell(
        "talkback-keyboard",
        [k("Alt+Ctrl+C", { label: "Column header", when: TB_BROWSE }), k("Alt+Ctrl+R", { label: "Row header", when: TB_BROWSE })],
        "No touch gesture is listed for headers.",
      ),
    },
  },
  {
    id: "table-read",
    category: "tables",
    task: "Read the whole row or column",
    keywords: ["read row", "read column", "say row"],
    cells: {
      nvda: cell("nvda-commands", [k("NVDA+Ctrl+Alt+Left Arrow", { label: "Row" }), k("NVDA+Ctrl+Alt+Up Arrow", { label: "Column" })]),
      jaws: cell("jaws-hotkeys", [k("Windows+Comma | Windows+Num Pad 5", { label: "Row" }), k("Windows+Period", { label: "Column" })]),
      narrator: cell("narrator-commands", [k("Ctrl+Shift+Alt+Right Arrow", { label: "Row" }), k("Ctrl+Shift+Alt+Down Arrow", { label: "Column" })]),
      "voiceover-mac": cell(
        ["vomac-interaction", "vomac-tables"],
        [
          k("VO+R {then R again}", { label: "Row, from the cursor to the end" }),
          k("VO+C {then C again}", { label: "Column, from the cursor to the bottom" }),
        ],
      ),
      "voiceover-ios": notListed("voios-gestures", IOS_NO_TABLE),
      talkback: notListed("talkback-keyboard", "No command to read a whole row or column is listed."),
    },
  },

  // ── Forms and modes ──────────────────────────────────────────────────────
  {
    id: "mode-switch",
    category: "forms",
    task: "Switch between reading and typing modes",
    keywords: ["browse mode", "focus mode", "forms mode", "virtual cursor", "scan mode", "quick nav", "application mode"],
    cells: {
      nvda: cell(["nvda-commands", "nvda-guide"], [
        k("NVDA+Space", { label: "Browse or focus mode" }),
        k("Escape", { label: "Back to browse mode", when: "After NVDA switched to focus mode by itself" }),
      ]),
      jaws: cell(
        ["jaws-hotkeys", "jaws-surfsup-forms", "jaws-keystrokes"],
        [
          k("Enter", { label: "Enter Forms Mode" }),
          k("Num Pad Plus", { label: "Exit Forms Mode" }),
          k("Insert+Z", { label: "Virtual Cursor on or off" }),
        ],
        `The Forms table gives [[Num Pad Plus]] alone, with no laptop key. [[Insert+Z]] is from ${OLD_JAWS_PAGE}.`,
      ),
      narrator: cell(["narrator-scan", "narrator-commands"], [k("Narrator+Space", { label: "Scan mode on or off" })]),
      "voiceover-mac": nearest(
        ["vomac-general", "vomac-quicknav"],
        [k("VO+Q", { label: "Single-key Quick Nav on or off" }), k("VO+Shift+Q", { label: "Arrow-key Quick Nav on or off" })],
        "Apple's guide describes no separate reading and typing modes. Quick Nav is the nearest switch: it sets whether single keys and arrow keys navigate or type.",
      ),
      "voiceover-ios": nearest(
        "voios-keyboard",
        [
          k("Left Arrow+Right Arrow", { label: "Quick Nav on or off", when: IOS_KEYS }),
          k("VO+Q", { label: "Single-key Quick Nav", when: IOS_KEYS }),
        ],
        "Touch has no modes. With a keyboard, Quick Nav sets whether keys navigate or type.",
      ),
      talkback: cell(
        "talkback-keyboard",
        [s("Press the [[TalkBack]] key twice", { label: "Browse mode on or off", when: TB_KEYS })],
        "Touch has no modes.",
      ),
    },
  },
  {
    id: "activate",
    category: "forms",
    task: "Activate the current item",
    keywords: ["click", "press", "open link", "select", "primary action", "enter"],
    cells: {
      nvda: cell(
        ["nvda-guide", "nvda-commands"],
        [
          k("Enter | Space", { when: "On a form field in browse mode" }),
          dl("NVDA+Num Pad Enter", "NVDA+Enter", { label: "Activate the navigator object" }),
        ],
        "The User Guide says, in its Microsoft Excel section, that [[Enter]] or [[Space]] on a form field either activates it or switches to focus mode, depending on the control.",
      ),
      jaws: cell("jaws-hotkeys", [k("Enter")], "Listed as Open Link and as Enter Forms Mode."),
      narrator: cell(["narrator-scan", "narrator-commands"], [k("Enter | Space", { when: SCAN }), k("Narrator+Enter", { label: "Do primary action" })]),
      "voiceover-mac": cell(["vomac-interaction", "vomac-keyboard"], [k("VO+Space")]),
      "voiceover-ios": cell(["voios-gestures", "voios-keyboard"], [g("Double tap"), k("VO+Space", { when: IOS_KEYS })]),
      talkback: cell(
        ["talkback-gestures", "talkback-keyboard"],
        [g("Double-tap"), k("TalkBack+Space", { when: TB_KEYS }), k("TalkBack+Enter", { when: TB_DEFAULT })],
      ),
    },
  },
  {
    id: "checkbox-combo",
    category: "forms",
    task: "Toggle a checkbox or open a combo box",
    keywords: ["check box", "tick", "select", "dropdown", "combobox", "expand"],
    cells: {
      nvda: cell(
        ["nvda-guide", "nvda-commands"],
        [k("Enter | Space", { when: "On a form field in browse mode" })],
        "The User Guide says this either activates the field or switches to focus mode, depending on the control. The sentence sits in its Microsoft Excel section. Nothing is documented for opening a combo box.",
      ),
      jaws: cell("jaws-hotkeys", [
        k("Space", { label: "Toggle a check box" }),
        k("Alt+Down Arrow", { label: "Open a combo box" }),
        k("Alt+Up Arrow", { label: "Close a combo box" }),
      ]),
      narrator: cell(
        ["narrator-scan", "narrator-basics"],
        [k("Enter | Space", { label: "Primary action", when: SCAN })],
        "Chapter 2 says to use the [[Tab]], arrow and [[Enter]] keys to work with checkboxes and buttons. Nothing is documented for opening a combo box.",
      ),
      "voiceover-mac": cell(
        "vomac-keyboard",
        [k("VO+Space")],
        "Apple says this performs the default action for the item, such as clicking a button or selecting a checkbox.",
      ),
      "voiceover-ios": cell("voios-gestures", [g("Double tap")], "Apple lists this as activating the selected item."),
      talkback: cell("talkback-gestures", [g("Double-tap")], "Google lists this as activating the focused item."),
    },
  },

  // ── Finding text ─────────────────────────────────────────────────────────
  {
    id: "find",
    category: "finding",
    task: "Find text on the page",
    keywords: ["search", "find", "screen search"],
    cells: {
      nvda: cell("nvda-commands", [k("NVDA+Ctrl+F", { when: BROWSE })]),
      jaws: cell(
        ["jaws-surfsup-find", "jaws-hotkeys", "jaws-keystrokes"],
        [
          k("Ctrl+F", { when: VIRTUAL }),
          dl("Ctrl+Insert+F", "Caps Lock+Ctrl+F", { when: "In programs that have their own Find dialog" }),
        ],
        `Surf's Up says JAWS Find is the default find in browsers, where [[Ctrl+F]] opens it. The JAWS Hotkeys page lists the second form with no condition, and ${OLD_JAWS_PAGE}, marks it "not in HTML".`,
      ),
      narrator: cell(["narrator-commands", "narrator-navigation"], [k("Narrator+Ctrl+F")]),
      "voiceover-mac": cell(["vomac-search", "vomac-find"], [k("VO+F")]),
      "voiceover-ios": cell(
        ["voios-keyboard", "voios-gestures"],
        [k("VO+F", { when: IOS_KEYS })],
        "The gesture list has no find gesture. The Item Chooser (two-finger triple tap) searches the items on the screen by name.",
      ),
      talkback: cell(
        ["talkback-gestures", "talkback-keyboard"],
        [g("Swipe left then down", { label: "Screen search" }), k("TalkBack+Ctrl+Slash", { when: "External keyboard" })],
      ),
    },
  },
  {
    id: "find-next",
    category: "finding",
    task: "Find the next and previous match",
    keywords: ["find next", "find again", "find previous", "search again"],
    cells: {
      nvda: cell("nvda-commands", pair("NVDA+F3", "NVDA+Shift+F3", BROWSE)),
      jaws: cell(
        ["jaws-hotkeys", "jaws-surfsup-find", "jaws-keystrokes"],
        [
          k("F3", { label: "Next", when: VIRTUAL }),
          k("Shift+F3", { label: "Previous", when: VIRTUAL }),
          dl("Insert+F3", "Caps Lock+F3", { label: "Next", when: OUTSIDE_WEB }),
          dl("Insert+Shift+F3", "Caps Lock+Shift+F3", { label: "Previous", when: OUTSIDE_WEB }),
        ],
        `On a web page [[Insert+F3]] opens Virtual HTML Features instead. The condition on the last two lines follows ${OLD_JAWS_PAGE}, which marks them "not in HTML".`,
      ),
      narrator: cell(["narrator-commands", "narrator-navigation"], pair("Narrator+F3", "Narrator+Shift+F3")),
      "voiceover-mac": cell(["vomac-search", "vomac-find"], pair("VO+G", "VO+Shift+G")),
      "voiceover-ios": notListed("voios-keyboard", "Apple lists a search command for an external keyboard ([[VO+F]]) and no find-next command."),
      talkback: cell(
        ["talkback-menu", "talkback-navigate"],
        [g("Choose the Screen search reading control, then swipe down for the next result or up for the previous")],
      ),
    },
  },

  // ── Settings useful when testing ─────────────────────────────────────────
  {
    id: "speech-rate",
    category: "settings",
    task: "Change the speech rate",
    keywords: ["speed", "faster", "slower", "voice rate", "speaking rate"],
    cells: {
      nvda: cell(
        "nvda-commands",
        [
          dl("NVDA+Ctrl+Left Arrow | NVDA+Ctrl+Right Arrow", "NVDA+Shift+Ctrl+Left Arrow | NVDA+Shift+Ctrl+Right Arrow", { label: "Move to the rate setting" }),
          dl("NVDA+Ctrl+Up Arrow | NVDA+Ctrl+Down Arrow", "NVDA+Shift+Ctrl+Up Arrow | NVDA+Shift+Ctrl+Down Arrow", { label: "Raise or lower it" }),
        ],
        "These are the synth settings ring commands. The ring also holds voice, pitch and volume.",
      ),
      jaws: cell("jaws-hotkeys", [
        k("Alt+Ctrl+Page Up | Alt+Ctrl+Page Down", { label: "Faster or slower, for now" }),
        k("Alt+Windows+Ctrl+Page Up | Alt+Windows+Ctrl+Page Down", { label: "Faster or slower, kept" }),
        k("Page Up | Page Down", { label: "Faster or slower", when: "During Say All" }),
      ]),
      narrator: cell(
        ["narrator-commands", "narrator-basics"],
        [k("Narrator+Plus", { label: "Faster" }), k("Narrator+Minus", { label: "Slower" })],
        "Microsoft means the physical plus and minus keys, with no [[Shift]].",
      ),
      "voiceover-mac": cell("vomac-voice", [
        k("VO+Command+Shift+Right Arrow", { label: "Step to the rate setting, repeating until you hear it" }),
        k("VO+Command+Shift+Up Arrow | VO+Command+Shift+Down Arrow", { label: "Raise or lower it" }),
      ]),
      "voiceover-ios": cell(
        ["voios-rotor", "voios-settings"],
        [g("Set the rotor to Speaking Rate, then swipe up or down"), s("Settings, Accessibility, VoiceOver, Speaking Rate")],
      ),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [
          g("Choose the Speech rate reading control, then swipe up to go faster or down to go slower"),
          k("TalkBack+Ctrl+Volume Up", { label: "Faster", when: TB_KEYS }),
          k("TalkBack+Ctrl+Volume Down", { label: "Slower", when: TB_KEYS }),
        ],
      ),
    },
  },
  {
    id: "speech-as-text",
    category: "settings",
    task: "Show what is spoken as text",
    keywords: ["speech viewer", "caption panel", "speech history", "speech recap", "transcript", "log"],
    cells: {
      nvda: cell(
        "nvda-guide",
        [s("NVDA menu, Tools, Speech Viewer")],
        "There is no default key. NV Access says to assign your own gesture if you want to toggle it from anywhere. [[NVDA+N]] opens the NVDA menu.",
      ),
      jaws: cell("jaws-hotkeys", [dl("Insert+Space > H", "Caps Lock+Space > H", { label: "Speech History" })]),
      narrator: cell(["narrator-commands", "narrator-basics"], [k("Narrator+Alt+X", { label: "Speech recap window" })]),
      "voiceover-mac": cell(["vomac-general", "vomac-caption"], [k("VO+Fn+Command+F10", { label: "Caption panel" })]),
      "voiceover-ios": cell("voios-settings", [s("Settings, Accessibility, VoiceOver, Caption Panel")]),
      talkback: nearest(
        ["talkback-menu", "talkback-keyboard", "talkback-settings"],
        [s("TalkBack menu, Copy last spoken phrase"), k("TalkBack+Ctrl+C", { label: "Copy last spoken phrase", when: TB_KEYS })],
        "Android Accessibility Help lists no on-screen display of speech. It mentions Developer settings for testing and debugging without describing them.",
      ),
    },
  },
  {
    id: "screen-curtain",
    category: "settings",
    task: "Blank the screen",
    keywords: ["screen curtain", "screen shade", "hide screen", "dim", "privacy", "black"],
    cells: {
      nvda: cell(
        "nvda-commands",
        [k("NVDA+Ctrl+Escape")],
        "Pressed once, the Screen Curtain stays on until NVDA restarts. Pressed twice, it stays on until you turn it off.",
      ),
      jaws: cell(["jaws-hotkeys", "jaws-whats-new"], [dl("Insert+Space > F11", "Caps Lock+Space > F11", { label: "Screen Shade" })]),
      narrator: cell(["narrator-commands", "narrator-basics"], [k("Narrator+Ctrl+C")]),
      "voiceover-mac": cell(["vomac-general", "vomac-curtain"], [k("VO+Shift+Fn+F11")]),
      "voiceover-ios": cell(
        ["voios-gestures", "voios-keyboard"],
        [g("Three-finger triple tap"), k("VO+Fn+Hyphen", { when: IOS_KEYS })],
        "Apple says to tap four times instead when Zoom is also on. On some keyboards the Globe key replaces [[Fn]].",
      ),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [s("TalkBack menu, Hide or show screen"), k("TalkBack+Brightness Up", { when: TB_KEYS })],
      ),
    },
  },
  {
    id: "pass-through",
    category: "settings",
    task: "Pass the next key or gesture through",
    keywords: ["pass key through", "bypass", "ignore next key", "pass-through", "standard gesture"],
    cells: {
      nvda: cell("nvda-commands", [k("NVDA+F2")]),
      jaws: cell("jaws-hotkeys", [dl("Insert+3", "Caps Lock+3")], "The [[3]] on the numbers row."),
      narrator: cell("narrator-commands", [k("Narrator+3")]),
      "voiceover-mac": cell(["vomac-general", "vomac-ignore"], [k("VO+Tab")]),
      "voiceover-ios": cell("voios-gestures", [g("Double-tap and hold until you hear three rising tones, then make the gesture")]),
      talkback: cell(
        ["talkback-gestures", "talkback-keyboard"],
        [g("4-finger double tap and hold", { when: TB_MULTI }), k("TalkBack+Shift+Escape", { when: TB_KEYS })],
      ),
    },
  },
  {
    id: "learn-mode",
    category: "settings",
    task: "Hear what a key or gesture does without using it",
    keywords: ["keyboard help", "input help", "input learning", "learn mode", "practice", "tutorial"],
    cells: {
      nvda: cell("nvda-commands", [k("NVDA+1")], "NV Access calls this input help mode. Press it again to leave."),
      jaws: cell("jaws-hotkeys", [dl("Insert+1", "Caps Lock+1")], "Freedom Scientific calls this Keyboard Help."),
      narrator: cell(["narrator-commands", "narrator-basics"], [k("Narrator+1")], "Microsoft calls this input learning."),
      "voiceover-mac": cell(["vomac-general", "vomac-learn"], [k("VO+K")], "Apple calls this Keyboard Help. Press it again to stop."),
      "voiceover-ios": cell(
        ["voios-onoff", "voios-keyboard"],
        [s("Settings, Accessibility, VoiceOver, VoiceOver Practice"), k("VO+K", { label: "VoiceOver Help", when: IOS_KEYS })],
        "With the keyboard, [[Escape]] turns VoiceOver Help off.",
      ),
      talkback: cell(
        ["talkback-gestures", "talkback-keyboard"],
        [g("4-finger tap", { label: "Practice gestures", when: TB_MULTI }), k("TalkBack+0", { label: "Practice keyboard shortcuts", when: TB_KEYS })],
      ),
    },
  },
  {
    id: "repeat-last",
    category: "settings",
    task: "Repeat or copy the last thing spoken",
    keywords: ["repeat", "say again", "copy last phrase", "last spoken"],
    cells: {
      nvda: cell("nvda-commands", [k("NVDA+X", { label: "Repeat" }), k("NVDA+Ctrl+X", { label: "Copy" })]),
      jaws: nearest(
        "jaws-hotkeys",
        [dl("Insert+Space > H", "Caps Lock+Space > H", { label: "Speech History" })],
        "The JAWS Hotkeys page lists no command to repeat or copy the last phrase.",
      ),
      narrator: cell(["narrator-commands", "narrator-basics"], [k("Narrator+X", { label: "Repeat" }), k("Narrator+Ctrl+X", { label: "Copy" })]),
      "voiceover-mac": cell("vomac-orientation", [k("VO+Z", { label: "Repeat" }), k("VO+Shift+C", { label: "Copy" })]),
      "voiceover-ios": cell("voios-keyboard", [k("VO+Shift+C", { label: "Copy", when: IOS_KEYS })], "No touch gesture is listed for this."),
      talkback: cell(
        ["talkback-menu", "talkback-keyboard"],
        [s("TalkBack menu, Copy last spoken phrase"), k("TalkBack+Ctrl+C", { label: "Copy", when: TB_KEYS })],
      ),
    },
  },
  {
    id: "open-menu",
    category: "settings",
    task: "Open the screen reader's menu or settings",
    keywords: ["menu", "settings", "preferences", "utility", "quick settings"],
    cells: {
      nvda: cell("nvda-commands", [k("NVDA+N", { label: "NVDA menu" })]),
      jaws: cell("jaws-hotkeys", [
        dl("Insert+J", "Caps Lock+Ctrl+Shift+J", { label: "JAWS window" }),
        dl("Insert+V", "Caps Lock+V", { label: "Quick Settings" }),
      ]),
      narrator: cell("narrator-intro", [k("Windows+Ctrl+N", { label: "Narrator settings" })]),
      "voiceover-mac": cell("vomac-general", [k("VO+Fn+F8", { label: "VoiceOver Utility" })]),
      "voiceover-ios": cell(["voios-gestures", "voios-settings"], [g("Two-finger quadruple tap", { label: "VoiceOver quick settings" })]),
      talkback: cell(
        ["talkback-gestures", "talkback-keyboard"],
        [
          g("3-finger tap", { label: "TalkBack menu", when: TB_MULTI }),
          g("Swipe down then right", { label: "TalkBack menu" }),
          k("TalkBack+Ctrl+M", { label: "TalkBack menu", when: TB_KEYS }),
        ],
      ),
    },
  },

  // ── Touch ────────────────────────────────────────────────────────────────
  {
    id: "touch-explore",
    category: "touch",
    task: "Explore by touch",
    keywords: ["explore by touch", "drag", "under finger", "touchscreen"],
    cells: {
      nvda: cell("nvda-guide", [g("Place one finger on the screen and move it around")]),
      jaws: cell("jaws-touch", [g("One-finger tap, or keep moving a finger around the screen")]),
      narrator: cell("narrator-commands", [g("Touch or drag a single finger")]),
      "voiceover-mac": cell("vomac-trackpad", [g("Touch, tap or drag a finger on the trackpad", { when: MAC_TRACKPAD })]),
      "voiceover-ios": cell("voios-gestures", [g("Drag a finger over the screen, or tap an item")]),
      talkback: cell(["talkback-gestures", "talkback-navigate"], [g("Drag a finger on the screen")]),
    },
  },
  {
    id: "touch-next",
    category: "touch",
    task: "Next and previous item by touch",
    keywords: ["swipe", "flick", "next", "previous"],
    cells: {
      nvda: cell("nvda-commands", [g("Flick right", { label: "Next", when: "Object mode" }), g("Flick left", { label: "Previous", when: "Object mode" })]),
      jaws: cell("jaws-touch", [g("Flick right", { label: "Next", when: "Touch navigation" }), g("Flick left", { label: "Previous", when: "Touch navigation" })]),
      narrator: cell("narrator-commands", [g("Flick left or right with one finger")]),
      "voiceover-mac": cell("vomac-trackpad", [g("Flick right", { label: "Next", when: MAC_TRACKPAD }), g("Flick left", { label: "Previous", when: MAC_TRACKPAD })]),
      "voiceover-ios": cell("voios-gestures", [g("Swipe right", { label: "Next" }), g("Swipe left", { label: "Previous" })]),
      talkback: cell("talkback-gestures", [g("Swipe right", { label: "Next" }), g("Swipe left", { label: "Previous" })]),
    },
  },
  {
    id: "touch-activate",
    category: "touch",
    task: "Activate by touch",
    keywords: ["double tap", "split tap", "click"],
    cells: {
      nvda: cell("nvda-commands", [g("Double-tap")]),
      jaws: cell("jaws-touch", [g("Double tap")]),
      narrator: cell("narrator-commands", [g("Double-tap, or hold with one finger and tap anywhere with a second finger")]),
      "voiceover-mac": cell(
        "vomac-trackpad",
        [g("Double-tap anywhere, or split-tap", { when: MAC_TRACKPAD })],
        "Apple's trackpad table calls this selecting an item.",
      ),
      "voiceover-ios": cell("voios-gestures", [g("Double tap"), g("Touch and hold the item with one finger, then tap with another")]),
      talkback: cell("talkback-gestures", [g("Double-tap")]),
    },
  },
  {
    id: "touch-scroll",
    category: "touch",
    task: "Scroll",
    keywords: ["scroll", "page up", "page down", "three finger"],
    cells: {
      nvda: notListed("nvda-commands", "The scroll commands in the Commands Quick Reference have no touch gesture assigned."),
      jaws: cell("jaws-touch", [g("Four-finger flick up or down", { label: "Up or down a page", when: "Text reading" })]),
      narrator: cell("narrator-commands", [g("Swipe left, right, up or down with two fingers")]),
      "voiceover-mac": cell("vomac-trackpad", [g("Three-finger flick up or down", { label: "One page down or up", when: MAC_TRACKPAD })]),
      "voiceover-ios": cell("voios-gestures", [
        g("Three-finger swipe up", { label: "Down one page" }),
        g("Three-finger swipe down", { label: "Up one page" }),
        g("Three-finger swipe left or right", { label: "Right or left one page" }),
      ]),
      talkback: cell("talkback-gestures", [g("2-finger swipe up or down"), g("2-finger swipe left or right")]),
    },
  },
  {
    id: "touch-rotor",
    category: "touch",
    task: "Choose what swipes move by",
    keywords: ["rotor", "reading controls", "views", "granularity", "navigation type"],
    cells: {
      nvda: cell("nvda-commands", [
        g("Flick down", { label: "Next element type", when: "Browse mode touch" }),
        g("Flick up", { label: "Previous element type", when: "Browse mode touch" }),
        g("3-finger tap", { label: "Switch touch mode" }),
      ]),
      jaws: cell("jaws-touch", [g("Two-finger flick right or left", { when: "Touch navigation" })]),
      narrator: cell("narrator-commands", [g("Flick up or down with one finger", { label: "Change view" })]),
      "voiceover-mac": cell("vomac-trackpad", [g("Two-finger rotate", { label: "Rotor", when: MAC_TRACKPAD })]),
      "voiceover-ios": cell(["voios-gestures", "voios-rotor"], [g("Rotate two fingers on the screen", { label: "Rotor" })]),
      talkback: cell(
        ["talkback-gestures", "talkback-navigate"],
        [
          g("Swipe up then down", { label: "Next reading control" }),
          g("Swipe down then up", { label: "Previous reading control" }),
          g("3-finger swipe down", { label: "Next", when: TB_MULTI }),
          g("3-finger swipe up", { label: "Previous", when: TB_MULTI }),
        ],
        "Navigate your device with TalkBack gives a three-finger swipe right or left for the same action.",
      ),
    },
  },
  {
    id: "touch-rotor-move",
    category: "touch",
    task: "Move by the chosen type",
    keywords: ["rotor", "reading control", "swipe up", "swipe down"],
    cells: {
      nvda: cell("nvda-commands", [g("Flick right", { label: "Next", when: "Browse mode touch" }), g("Flick left", { label: "Previous", when: "Browse mode touch" })]),
      jaws: cell("jaws-touch", [g("Flick down or up", { when: "Touch navigation" })]),
      narrator: cell(["narrator-commands", "narrator-touch"], [g("Flick left or right with one finger")], "Moves by the view you chose."),
      "voiceover-mac": cell("vomac-trackpad", [g("Flick down", { label: "Next", when: MAC_TRACKPAD }), g("Flick up", { label: "Previous", when: MAC_TRACKPAD })]),
      "voiceover-ios": cell("voios-gestures", [g("Swipe down", { label: "Next" }), g("Swipe up", { label: "Previous" })]),
      talkback: cell("talkback-gestures", [g("Swipe down", { label: "Next" }), g("Swipe up", { label: "Previous" })]),
    },
  },
  {
    id: "touch-back",
    category: "touch",
    task: "Go back or dismiss",
    keywords: ["back", "escape", "dismiss", "scrub", "close"],
    cells: {
      nvda: notListed("nvda-commands", "No touch gesture for going back or pressing [[Escape]] is listed."),
      jaws: cell("jaws-touch", [g("Two-finger swipe right then left", { label: "Same as [[Escape]]" })]),
      narrator: cell("narrator-commands", [g("Triple-tap with two fingers", { label: "Dismiss context menus" })]),
      "voiceover-mac": cell("vomac-trackpad", [g("Two-finger scrub back and forth", { label: "Same as [[Escape]]", when: MAC_TRACKPAD })]),
      "voiceover-ios": cell(
        ["voios-gestures", "voios-keyboard"],
        [g("Two-finger scrub: move two fingers back and forth three times quickly"), k("Escape", { when: IOS_KEYS })],
      ),
      talkback: cell(
        ["talkback-gestures", "talkback-keyboard"],
        [
          g("Swipe down then left"),
          g("2-finger swipe from the left or right edge of the screen", { when: "Gesture navigation on" }),
          k("TalkBack+Delete", { when: TB_DEFAULT }),
        ],
        "The Enhanced keymap leaves Back unassigned.",
      ),
    },
  },
  {
    id: "touch-home",
    category: "touch",
    task: "Go to the Home screen",
    keywords: ["home", "home screen", "launcher"],
    cells: {
      nvda: notApplicable("nvda-commands", DESKTOP_ONLY_NOTE),
      jaws: notApplicable("jaws-touch", DESKTOP_ONLY_NOTE),
      narrator: notApplicable("narrator-commands", DESKTOP_ONLY_NOTE),
      "voiceover-mac": notApplicable("vomac-trackpad", DESKTOP_ONLY_NOTE),
      "voiceover-ios": cell(
        ["voios-operate", "voipad-operate", "voios-keyboard", "voipad-keyboard"],
        [
          g("Drag one finger up from the bottom edge until you feel a vibration or hear two rising tones, then lift", { when: "iPhone with Face ID or iPhone Duo" }),
          g("Drag one finger up from the bottom edge until you hear two rising tones, then lift", { when: "iPad" }),
          s("Press the Home button", { when: "iPhone SE, or an iPad with a Home button" }),
          k("VO+H", { when: IOS_KEYS }),
        ],
      ),
      talkback: cell(
        ["talkback-gestures", "talkback-keyboard"],
        [
          g("Swipe up then left"),
          g("2-finger swipe up from the bottom", { when: "Gesture navigation on" }),
          k("TalkBack+Ctrl+H", { when: TB_DEFAULT }),
        ],
        "The Enhanced keymap leaves Home unassigned.",
      ),
    },
  },
]

// ---------------------------------------------------------------------------
// What the page leaves out, stated on the page
// ---------------------------------------------------------------------------

export const notCovered: string[] = [
  "Braille display commands and braille input.",
  "Commands for specific apps such as Word, Excel, Outlook or Mail.",
  "Text selection, editing and clipboard commands.",
  "Commands that you or your organisation have reassigned. Each vendor documents a way to change keys or gestures, so the defaults here may not be yours.",
  "Narrator's Legacy keyboard layout, the JAWS Table Layer, and VoiceOver's numeric keypad and Option key commands on a Mac.",
  "Screen readers other than these six.",
  "How each screen reader announces a given element. A command tells you how to get somewhere, not what you will hear there.",
]

// ---------------------------------------------------------------------------
// Key notation
// ---------------------------------------------------------------------------

export interface KeyRange {
  from: string
  to: string
}
/** One step: keys pressed together, with optional plain words after them. */
export interface KeyStep {
  keys: (string | KeyRange)[]
  suffix?: string
}
/** One alternative: steps pressed in order. */
export type KeySequence = KeyStep[]

/** Turn the notation described at the top of this file into alternatives, steps and keys. */
export function parseKeys(notation: string): KeySequence[] {
  return notation.split(" | ").map((alternative) =>
    alternative.split(" > ").map((rawStep) => {
      const suffixMatch = rawStep.match(/^(.*?)\s*\{([^}]*)\}$/)
      const chord = suffixMatch ? suffixMatch[1] : rawStep
      const step: KeyStep = {
        keys: chord
          .split("+")
          .map((part) => part.trim())
          .filter(Boolean)
          .map((part) => {
            const range = part.split("~")
            return range.length === 2 ? { from: range[0], to: range[1] } : part
          }),
      }
      if (suffixMatch && suffixMatch[2]) step.suffix = suffixMatch[2]
      return step
    }),
  )
}

/** Prose with [[notation]] key marks, as plain words. */
export function plainText(text: string): string {
  return text.replace(/\[\[(.+?)\]\]/g, (_match, notation: string) => keysToText(notation))
}

/** The notation as plain words, for search, FAQ answers and accessible names. */
export function keysToText(notation: string): string {
  return parseKeys(notation)
    .map((sequence) =>
      sequence
        .map((step) => {
          const keys = step.keys.map((key) => (typeof key === "string" ? key : `${key.from} to ${key.to}`)).join("+")
          return step.suffix ? `${keys} ${step.suffix}` : keys
        })
        .join(", then "),
    )
    .join(" or ")
}

/** A command line as one plain sentence fragment. Layout picks the desktop or laptop keys. */
export function lineToText(line: CommandLine, layout: "desktop" | "laptop" = "desktop"): string {
  const notation = line.keys ?? (layout === "laptop" ? line.laptop : line.desktop)
  const body = notation ? keysToText(notation) : plainText(line.gesture ?? line.steps ?? "")
  return line.label ? `${plainText(line.label)}: ${body}` : body
}

// ---------------------------------------------------------------------------
// Counts, derived so the page never types one
// ---------------------------------------------------------------------------

export const screenReaderIds: ScreenReaderId[] = screenReaders.map((reader) => reader.id)

export const commandRowCount = commandRows.length

/** Every documented way of doing a task, across all rows and screen readers. */
export const commandCount = commandRows.reduce(
  (total, row) => total + screenReaderIds.reduce((sum, id) => sum + row.cells[id].lines.length, 0),
  0,
)

/** Cells where the vendor documents no command for the task. */
export const gapCount = commandRows.reduce(
  (total, row) => total + screenReaderIds.filter((id) => row.cells[id].status !== "documented").length,
  0,
)

export function getScreenReader(id: ScreenReaderId): ScreenReaderInfo {
  const reader = screenReaders.find((entry) => entry.id === id)
  if (!reader) throw new Error(`screen-reader-commands: unknown screen reader "${id}"`)
  return reader
}

export function getCommandRow(id: string): CommandRow {
  const row = commandRows.find((entry) => entry.id === id)
  if (!row) throw new Error(`screen-reader-commands: unknown row "${id}"`)
  return row
}
