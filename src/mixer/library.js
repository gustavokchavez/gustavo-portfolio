// Original instrumentals by WebSpread OS. Public domain dedication and file checksums:
// https://wsos.app/media/music/LICENSES.json  ·  https://creativecommons.org/publicdomain/zero/1.0/
export const records = [
  {
    id: "warehouse-semaphore",
    name: "Warehouse Semaphore",
    key: "8A",
    seconds: 61.44,
    start: 0.5,
    bytes: 812457,
    sha256: "ddeb765a1100dec495c3ddc10b70b3a155d9e67bd2aee8677289c34184bfeaa4",
  },
  {
    id: "gravel-groove-engine",
    name: "Gravel Groove Engine",
    key: "7A",
    seconds: 61.936667,
    start: 0.5,
    bytes: 807617,
    sha256: "86bbb3f04f7233a485a20426123e575135281735b3b63c0daedda5e57a866b8b",
  },
  {
    id: "bolt-cutter-bounce",
    name: "Bolt Cutter Bounce",
    key: "6A",
    seconds: 60.953333,
    start: 0.5,
    bytes: 788922,
    sha256: "09e75b2d33f512fd2acfbb8dbc5857c84e811b3be622e0987c887973f254cb5a",
  },
  {
    id: "rubber-floor",
    name: "Rubber Floor",
    key: "11A",
    seconds: 60.473333,
    start: 0.5,
    bytes: 788180,
    sha256: "165a19f6d5fc4cebba45fe32d19c849a4d2fac21057bc2474582a7f4056b4958",
  },
];
export const bpm = 127;
export const beats = 128;
export const cycle = (beats * 60) / bpm;
export const audioPath = (record) => "/audio/" + record.id + ".m4a";
export const sourceLink = (record) => "https://wsos.app/music/" + record.id;
