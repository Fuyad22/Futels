// The Futels Shield Android app files on this site (public/downloads). Update this whenever the files are replaced:
// version, size and the SHA-256 of each file (Get-FileHash <file> -Algorithm SHA256).
// `main` is the 64-bit build that almost every phone made since about 2017 needs; `older` is for 32-bit phones.
// Both are signed with the Futels Shield release key (certificate SHA-256 e0c6cd3e…8d8c28): updates only install over
// an app signed with the same key, so that key (C:\Users\fuyad\.android\shield-release.jks) must never be lost.
export const SHIELD_APK = {
  version: "0.3.1",
  main: { file: "/downloads/futels-shield.apk", size: "16.2 MB", sha256: "ccc8443a55d4bdaf22d98504dc4fe8166f55c6357b7aa66a92d80e69c0504d91" },
  older: { file: "/downloads/futels-shield-32bit.apk", size: "13.6 MB", sha256: "dc101231fc27d8a523449151df0739f2571aec141616466abc67e4d8bf6d15b9" },
};
