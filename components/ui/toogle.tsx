import { BaseSyntheticEvent } from 'react';

interface IToggle {
  height: string;
  width: string;
  isChecked: boolean;
  callback: (e: BaseSyntheticEvent) => void;
  id?: string;
  disabled?: boolean;
}

const Toggle = (props: IToggle) => {
  const height = props?.height;
  const width = props?.width;
  const isChecked = props?.isChecked;
  const callback = props?.callback;
  const id = props?.id;
  const disabled = props?.disabled;
  return (
    <>
      <label className="toogle" style={{ width: width, height: height }}>
        <input
          type="checkbox"
          checked={isChecked}
          onChange={(e) => callback(e)}
          id={`${id ? id : ''}`}
          disabled={disabled}
        />
        <span className="toogle__slider toogle__round"></span>
      </label>

      <style jsx>
        {`
          .toogle {
            position: relative;
            display: inline-block;
            border-radius: 25px;
            background: #cbd5e1;
          }

          .toogle input {
            opacity: 0;
            width: 0;
            height: 0;
          }

          .toogle__slider {
            position: absolute;
            cursor: ${disabled ? 'default' : 'pointer'};
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            /* The track's colour (and its focus ring), as the old 'all 0.2s' animated them. */
            transition:
              background-color 0.2s ease,
              box-shadow 0.2s ease;
          }

          .toogle__slider:before {
            position: absolute;
            content: '';
            height: 12px;
            width: 12px;
            left: 3px;
            bottom: 2px;
            top: 2px;
            background-color: white;
            transition: transform 0.2s ease;
          }

          input:checked + .toogle__slider {
            background-color: ${disabled ? '#93C5FD' : '#156ff7'};
          }

          input:focus + .toogle__slider {
            box-shadow: 0 0 1px #2196f3;
          }

          input:checked + .toogle__slider:before {
            -webkit-transform: translateX(10px);
            -ms-transform: translateX(10px);
            transform: translateX(10px);
          }

          .toogle__slider.toogle__round {
            border-radius: 34px;
          }

          .toogle__slider.toogle__round:before {
            border-radius: 50%;
          }

          @media (prefers-reduced-motion: reduce) {
            .toogle__slider,
            .toogle__slider:before {
              transition: none;
            }
          }
        `}
      </style>
    </>
  );
};

export default Toggle;
