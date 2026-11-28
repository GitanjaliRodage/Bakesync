export { SectionHeading };

import type { ReactNode } from 'react';

export interface SectionHeadingProps {
  title: string;
  eyebrow?: string;
  description?: string;
  action?: ReactNode;
  align?: 'left' | 'center';
  className?: string;
}

export default function SectionHeading({
  title,
  eyebrow,
  description,
  action,
  align = 'left',
  className = '',
}: SectionHeadingProps) {
  return (
    <div className={`section-heading section-heading-${align} ${className}`.trim()}>
      <div className="section-heading-copy">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2>{title}</h2>
        {description ? <p className="lead">{description}</p> : null}
      </div>
      {action ? <div className="section-heading-action">{action}</div> : null}
    </div>
  );
}
