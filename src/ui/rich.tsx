import { Fragment, type ReactNode } from 'react';
import { parseAlg } from '../cube/notation';
import { Cap } from './bits';

/** Turns "**bold** and `R U'`" into elements: bold text and small pictures of turns. */
export function Rich({ text }: { text: string }): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('`'))
          return (
            <span key={i} className="inline-caps">
              {parseAlg(part.slice(1, -1)).map((move, k) => (
                <Cap key={k} move={move} size="small" />
              ))}
            </span>
          );
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
