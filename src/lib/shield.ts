// The Futels Shield Android app files on this site (the apk folder, served through /downloads, which needs a login). Update this whenever the files are replaced:
// version, size and the SHA-256 of each file (Get-FileHash <file> -Algorithm SHA256).
// `main` is the 64-bit build that almost every phone made since about 2017 needs; `older` is for 32-bit phones.
// Both are signed with the Futels Shield release key (certificate SHA-256 e0c6cd3e…8d8c28): updates only install over
// an app signed with the same key, so that key (C:\Users\fuyad\.android\shield-release.jks) must never be lost.
export const SHIELD_APK = {
  version: "0.4.0",
  main: { file: "/downloads/futels-shield.apk", size: "16.3 MB", sha256: "8c9209cd8b03a6fb53d57817bb10b569069ea36a0dc7a950bc5f9404117a7b30" },
  older: { file: "/downloads/futels-shield-32bit.apk", size: "13.8 MB", sha256: "139f36b4c1a9bd745c2c9e22093897de59eea3b77acd347819a291ed399e71d9" },
};
