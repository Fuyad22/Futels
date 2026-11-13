// The Futels Shield Android app files on this site (public/downloads). Update this whenever the files are replaced:
// version, size and the SHA-256 of each file (Get-FileHash <file> -Algorithm SHA256).
// `main` is the 64-bit build that almost every phone made since about 2017 needs; `older` is for 32-bit phones.
// Both are signed with the Futels Shield release key (certificate SHA-256 e0c6cd3e…8d8c28): updates only install over
// an app signed with the same key, so that key (C:\Users\fuyad\.android\shield-release.jks) must never be lost.
export const SHIELD_APK = {
  version: "0.2.0",
  main: { file: "/downloads/futels-shield.apk", size: "16 MB", sha256: "c7b418503076aad182b9eadcdf146fa41e0dd7fccb7a44d9f5d13b2f24a3d73f" },
  older: { file: "/downloads/futels-shield-32bit.apk", size: "13.6 MB", sha256: "68ed323effbb08f2b2fcbb938e32645ac33ef6fe8ed5724bec77498740a7f5a2" },
};
