import { useEffect, useRef } from 'react';

export default function Console({ output, figures, truncated, empty }) {
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [output, figures]);

  if (!output.length && !figures.length) return <p className="placeholder">{empty}</p>;

  return (
    <div className="console">
      <pre className="console-text" aria-live="polite">
        {output.map((chunk, i) => (
          <span key={i} className={`stream-${chunk.stream}`}>
            {chunk.text}
          </span>
        ))}
        {truncated && <span className="stream-system">{'\n… output truncated …\n'}</span>}
      </pre>
      {figures.map((png, i) => (
        <img key={i} className="figure" src={`data:image/png;base64,${png}`} alt={`Figure ${i + 1} from your code`} />
      ))}
      <div ref={end} />
    </div>
  );
}
