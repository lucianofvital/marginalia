export default (timeline, lines) => lines.forEach((line, index) => {
  timeline.fromTo(line, { opacity: 0, x: index % 2 ? 65 : -65, rotate: index % 2 ? 7 : -7, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, x: 0, rotate: 0, clipPath: 'inset(0 0% 0 0)', duration: .7, ease: 'power3.out' }, index * .36);
});
