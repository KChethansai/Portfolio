/**
 * Eyebrow + heading whose lines reveal from behind a mask.
 * Wrap lines in [data-lines]; animate with revealLines() from lib/motion
 * inside the section's gsap.context().
 */
export default function SectionHeading({ eyebrow, lines, id, className = '' }) {
  return (
    <div className={className}>
      <p className="eyebrow" data-fade>
        {eyebrow}
      </p>
      <h2 id={id} data-lines className="display t-h2 mt-5">
        {lines.map((line) => (
          <span key={line} className="lm">
            <span data-line-inner className="li">
              {line}
            </span>
          </span>
        ))}
      </h2>
    </div>
  )
}
