// Each lesson's video (2026-12-06: the owners will record one per article; fanout.sh puts its video right under the title).
// The space is on every article now: a 16:9 frame under the title card that says the video is coming, and a Video button in the lesson bar.
// To add a video, add a line here and the files under /videos/ (the site's CSP allows media from the site itself only:
// a YouTube or Vimeo embed would need frame-src for that host in hosting/routes.json):
//
//   'concepts/caching': { src: '/videos/caching.mp4', poster: '/videos/caching.webp', length: '7:27', captions: '/videos/caching.en.vtt' },
//
// src: an MP4 or WebM file; poster (optional): the still shown before it plays; length: as shown beside the label;
// captions (optional, but every video should have them): a WebVTT file in English.
export const VIDEOS = {};

/** the video of an article, or null while it has none */
export const videoFor = (section, slug) => VIDEOS[`${section}/${slug}`] || null;
