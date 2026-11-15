// The Futels Shield Android app files on this site (the apk folder, served through /downloads, which needs a login). Update this whenever the files are replaced:
// version, size and the SHA-256 of each file (Get-FileHash <file> -Algorithm SHA256).
// `main` is the 64-bit build that almost every phone made since about 2017 needs; `older` is for 32-bit phones.
// Both are signed with the Futels Shield release key (certificate SHA-256 e0c6cd3e…8d8c28): updates only install over
// an app signed with the same key, so that key (C:\Users\fuyad\.android\shield-release.jks) must never be lost.
export const SHIELD_APK = {
  version: "0.4.1",
  main: { file: "/downloads/futels-shield.apk", size: "16.4 MB", sha256: "ac3dfc171f7a88f7b79ab73e77bf292e5d159fe740cd67848779626628d99447" },
  older: { file: "/downloads/futels-shield-32bit.apk", size: "13.9 MB", sha256: "4001f4b3cd3dfd119ee0aabf4d88f1019fabdd44c1fa22162558d4fca6fcfe51" },
};
