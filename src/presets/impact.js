export default (timeline, lines) => lines.forEach((line, index) => {
  timeline.fromTo(line, { opacity: 0, scale: 1.18, yPercent: 35 }, { opacity: 1, scale: 1, yPercent: 0, ease: 'power4.out', duration: .45 }, index * .32);
});
