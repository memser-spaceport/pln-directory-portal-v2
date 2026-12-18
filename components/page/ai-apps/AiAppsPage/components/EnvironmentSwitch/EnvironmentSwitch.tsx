'use client';

import clsx from 'clsx';
import { PillSwitch } from '@/components/ui/PillSwitch';
import type { AiAppTargetEnvironment } from '@/services/ai-apps/ai-apps.service';

import s from './EnvironmentSwitch.module.scss';

type Props = {
  label: string;
  value: AiAppTargetEnvironment;
  disabled: boolean;
  onChange: (value: AiAppTargetEnvironment) => void;
  className?: string;
};

export function EnvironmentSwitch({ label, value, disabled, onChange, className }: Props) {
  return (
    <PillSwitch
      kind="tabs"
      label={label}
      options={[
        { value: 'prod', label: 'Production', disabled },
        { value: 'preview', label: 'Preview', disabled },
      ]}
      value={value}
      onChange={onChange}
      className={clsx(s.track, className)}
      optionClassName={s.option}
      activeOptionClassName={s.active}
      pillClassName={s.pill}
    />
  );
}
