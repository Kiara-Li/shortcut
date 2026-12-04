# Install Crosskey for Mac

## Download

Open [Crosskey Releases](https://github.com/Kiara-Li/shortcut/releases) and choose the **Crosskey … universal.dmg** file. The universal build contains Apple silicon and Intel executables and targets macOS 13 or later. Intel and older macOS runtime testing is still pending.

The **Source code** archives are for developers. Friends testing the app should download the `.dmg`; the `.zip` containing `Crosskey.app` is an alternative.

## Install and open

1. Open the `.dmg` and drag **Crosskey** onto **Applications**.
2. Open **Applications → Crosskey**. You can eject the disk image afterward.
3. This beta is ad-hoc signed, without an Apple Developer ID or Apple notarization. If macOS cannot verify its developer, follow [Apple’s instructions](https://support.apple.com/en-us/102445): after trying to open it, go to **System Settings → Privacy & Security → Open Anyway**, and confirm only if you trust the download. Your Mac may require your password or Touch ID. You do not need to turn off Gatekeeper.
4. If macOS says the app is damaged or will harm your computer, stop and [report it](https://github.com/Kiara-Li/shortcut/issues/new?template=test-feedback.yml) instead of bypassing that warning.

## Allow shortcut access

In **System Settings → Privacy & Security → Accessibility**, enable **Crosskey**. If it is missing, use **+** and select `/Applications/Crosskey.app`.

Accessibility lets Crosskey recognize and replace supported shortcuts while you use the selected app. It does not request Screen Recording, Contacts, camera or microphone access.

## First use

1. In Crosskey Settings, choose the app you are using and click **Save changes**.
2. Choose **Learning** or **Remapping**.
3. Turn **Figma Mode** on, then switch to a canvas in the selected app. Test with a spare document first.

For example, in Illustrator, Figma’s **K** is associated with Illustrator’s **S** for Scale. Learning shows the target key for you to press; Remapping submits the target key for you. Selecting a tool still leaves the actual drawing or editing to you.

Press **⌘ three times** to toggle Figma Mode. Crosskey starts off after relaunch or changing apps. It preserves native input in other apps and protected text contexts. The beta assumes default US QWERTY keys and Adobe shortcuts.

## Update or quit

Quit Crosskey from its app menu before replacing it in Applications. A new ad-hoc signature may require restoring its Accessibility permission. If toggling the entry does not help, remove the old Crosskey entry and add `/Applications/Crosskey.app` again.

Closing the main window leaves Crosskey running in the menu bar. Choose **Quit Crosskey** to stop it.

## Feedback

[Send test feedback](https://github.com/Kiara-Li/shortcut/issues/new?template=test-feedback.yml). Include the release version, macOS version, selected app and mode, the keys you pressed, and what happened.
