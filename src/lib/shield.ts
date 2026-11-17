// The Futels Shield Android app files on this site (the apk folder, served through /downloads, which needs a login). Update this whenever the files are replaced:
// version, size and the SHA-256 of each file (Get-FileHash <file> -Algorithm SHA256).
// `main` is the 64-bit build that almost every phone made since about 2017 needs; `older` is for 32-bit phones.
// Both are signed with the Futels Shield release key (certificate SHA-256 e0c6cd3e…8d8c28): updates only install over
// an app signed with the same key, so that key (C:\Users\fuyad\.android\shield-release.jks) must never be lost.
export const SHIELD_APK = {
  version: "0.4.2",
  main: { file: "/downloads/futels-shield.apk", size: "16.4 MB", sha256: "ff1276ff21f233d628dd75a9712e7121d29b2db89dca71744a0e905325f99b88" },
  older: { file: "/downloads/futels-shield-32bit.apk", size: "13.6 MB", sha256: "8c35eab880a08688e69f0b1200860d903e8e489e8191538405ff6213e50ad87b" },
};
