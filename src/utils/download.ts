export const downloadLink = (
  edition: string,
  version: string,
  arch: string,
  device: string,
  installer: string,
) => {
  // everything but rdm is on 45

  if (installer == "readymade") {
    version = "43"
  } else {
    version = "45"
  }

  if (device === "rpi5" || device === "pinebookpro") {
    return `/fyra-images/images/ultramarine/${version}/${edition}-base-disk-aarch64.img.zst`;
  }

  const base = `/fyra-images/isos/ultramarine/${version}`;

  if (version === "43") {
    return `${base}/ultramarine-${edition}-${version}-${device === "generic" ? `live${installer === "anaconda" ? "-anaconda" : ""}` : device}-${arch}.iso`;
  }

  const name = [device === "generic" ? null : device, edition === "plasma" ? null : edition, version]
    .filter(Boolean)
    .join("-");

  return `${base}/ultramarine-${name}-${device === "generic" ? "live-anaconda-" : ""}${arch}.iso`;
}
