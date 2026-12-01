'use client';

import { useState } from 'react';
interface CopyTextProps {
  textToCopy: string;
  children: any;
  onCopyCallback?: (answer: string) => Promise<void>;
  /**
   * Which edge of the trigger "Copied!" lines up with. `end` keeps it inside the right edge of a narrow column (the
   * Copy Code button at the end of a code block header in the agent panel, LAB-3476).
   */
  align?: 'start' | 'end';
}
const CopyText = ({ textToCopy, children, onCopyCallback, align = 'start' }: CopyTextProps) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    // Copy text to clipboard
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    if (onCopyCallback) {
      await onCopyCallback(textToCopy);
    }
    // Hide the message after 3 seconds
    setTimeout(() => {
      setCopied(false);
    }, 1500);
  };

  return (
    <>
      <div className="cn" onClick={handleCopy}>
        {children}
        {copied && <span className={`cn__copied cn__copied--${align}`}>Copied!</span>}
      </div>
      <style jsx>{`
        .cn {
          position: relative;
          cursor: pointer;
          height: auto;
          width: auto;
        }
        .cn__copied {
          position: absolute;
          bottom: -25px;
          left: 16px;
          padding: 4px 8px;
          font-size: 12px;
          background: black;
          color: white;
          border-radius: 8px;
          white-space: nowrap;
          z-index: 1;
        }
        .cn__copied--end {
          left: auto;
          right: 0;
        }
      `}</style>
    </>
  );
};

export default CopyText;
