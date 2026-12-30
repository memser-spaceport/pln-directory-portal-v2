import { clsx } from 'clsx';
import React, { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';

import { Input } from '@base-ui-components/react/input';
import { Option } from '@/components/form/FormSelect/types';

import { SearchIcon, CloseIcon, ArrowBackIcon } from '@/components/icons';

import s from './MobileFormSelectView.module.scss';

interface Props {
  name: string;
  backLabel?: string;
  placeholder: string;
  searchTerm: string;
  setSearchTerm: (searchTerm: string) => void;
  toggleOpen: () => void;
  options: Option[];
  isLoading?: boolean;
  notFoundContent?: ReactNode;
  onChange?: (value: Option | null) => void;
  renderSelectOption: (option: Option) => ReactNode;
  hideOptionsWhenEmpty?: boolean;
}

export function MobileFormSelectView(props: Props) {
  const {
    name,
    options,
    isLoading,
    onChange,
    backLabel,
    toggleOpen,
    placeholder,
    searchTerm,
    setSearchTerm,
    notFoundContent,
    renderSelectOption,
    hideOptionsWhenEmpty,
  } = props;

  const { watch, setValue } = useFormContext();

  const value = watch(name);

  function renderMobileOptions() {
    // If hideOptionsWhenEmpty is true and searchTerm is empty, only show notFoundContent
    if (hideOptionsWhenEmpty && !searchTerm.trim()) {
      return (
        <div className={s.notFound} onClick={toggleOpen}>
          {notFoundContent}
        </div>
      );
    }

    const filtered = options.filter((item) => item.label.toLowerCase().includes(searchTerm.toLowerCase()));

    if (filtered.length === 0) {
      return (
        <div className={s.notFound} onClick={toggleOpen}>
          <span>{isLoading ? 'Loading options…' : 'No options found'}</span>
          {notFoundContent}
        </div>
      );
    }

    const optionElements = filtered.map((item) => {
      return (
        <div
          key={item.value}
          className={clsx(s.option, {
            [s.active]: value?.value === item.value,
          })}
          onClick={() => {
            setValue(name, item, { shouldValidate: true, shouldDirty: true });
            onChange?.(item);
            toggleOpen();
          }}
        >
          {renderSelectOption(item)}
        </div>
      );
    });

    return optionElements;
  }

  return (
    <div className={s.root}>
      <div className={s.header}>
        <button type="button" className={s.backWrapper} onClick={toggleOpen}>
          <ArrowBackIcon className={s.backIcon} /> {backLabel}
        </button>
        <button type="button" onClick={toggleOpen}>
          <CloseIcon className={s.closeIcon} />
        </button>
      </div>
      <div className={s.searchWrapper}>
        <Input
          autoFocus
          className={s.searchInput}
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          /* The list is inside the form it belongs to, and Enter here must not submit it. */
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
        />
        <SearchIcon className={s.searchIcon} />
      </div>
      <div className={s.options} data-testid="mobile-select-options">
        {renderMobileOptions()}
      </div>
      {notFoundContent && (
        <div className={s.notFound} onClick={toggleOpen}>
          {notFoundContent}
        </div>
      )}
    </div>
  );
}
