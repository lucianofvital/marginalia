export default (timeline, lines) => lines.forEach((line, index) => {
  timeline.fromTo(line, { opacity: 0, y: 22 }, { opacity: 1, y: 0, ease: 'sine.inOut', duration: 1.1 }, index * .8);
});
