import React, { useMemo } from 'react';
import { CollapsibleSection } from '@/components/core/application-search/components/CollapsableSection';

import s from './FullSearchResults.module.scss';
import { ContentLoader } from '@/components/core/application-search/components/ContentLoader';
import { SearchResultsSection } from '@/components/core/application-search/components/SearchResultsSection';
import { useFullApplicationSearch } from '@/services/search/hooks/useFullApplicationSearch';
import { FoundItem, SearchResult } from '@/services/search/types';
import { SearchCategories } from '@/components/core/application-search/components/SearchCategories';
import { NothingFound } from '@/components/core/application-search/components/NothingFound';
import { InviteThemCopy } from '@/components/common/InviteThemCopy';

interface Props {
  searchTerm: string;
  onTryAiSearch: () => void;
  onAskAi?: (item: FoundItem) => void;
  /** A result was pressed. `staysOpen`: it opens in a new tab, so the search does not close. */
  onSelect?: (staysOpen?: boolean) => void;
  onClose?: () => void;
  activeCategory: keyof SearchResult | null;
  setActiveCategory: (category: keyof SearchResult | null) => void;
  mode?: 'regular' | 'ai';
  onToggleMode?: (mode: 'regular' | 'ai') => void;
  /** LAB-3398 R16: a signed-in viewer sees "Invite them." when the search has no results. */
  isLoggedIn?: boolean;
}

export const FullSearchResults = ({
  searchTerm,
  onTryAiSearch,
  onAskAi,
  onSelect,
  onClose,
  activeCategory,
  setActiveCategory,
  mode,
  onToggleMode,
  isLoggedIn,
}: Props) => {
  const { data, isLoading, isError } = useFullApplicationSearch(searchTerm);

  const totalFound =
    (data?.teams?.length ?? 0) +
    (data?.events?.length ?? 0) +
    (data?.members?.length ?? 0) +
    (data?.projects?.length ?? 0) +
    (data?.forumThreads?.length ?? 0);

  const sortedData = useMemo(() => {
    if (!data) {
      return [];
    }

    const sortedByKey = Object.keys(data)
      .map((key) => {
        return {
          key,
          length: data[key as keyof SearchResult]?.length ?? 0,
        };
      })
      .sort((a, b) => {
        if (a.key === 'top') {
          return -1;
        }

        if (a.length > b.length) {
          return -1;
        }

        if (a.length < b.length) {
          return 1;
        }

        return 0;
      });

    return sortedByKey
      .map((item) => {
        const values = data[item.key as keyof SearchResult];
        return {
          label: getLabel(item.key),
          disabled: !values?.length,
          values,
          key: item.key,
        };
      })
      .filter(Boolean);
  }, [data]);

  function renderContent() {
    if (isLoading) {
      return <ContentLoader />;
    }

    if (!totalFound && searchTerm) {
      return (
        <>
          <NothingFound onClick={onTryAiSearch} searchTerm={searchTerm} />
          {isLoggedIn && !!data && !isError && (
            <InviteThemCopy className={s.invite} testId="search-invite" onClick={onClose} />
          )}
        </>
      );
    }

    // LAB-3398 R16: the Members tab stays visible at 0, so it gets the same invite copy.
    if (isLoggedIn && activeCategory === 'members' && !data?.members?.length) {
      return <InviteThemCopy className={s.invite} testId="search-invite" onClick={onClose} />;
    }

    return sortedData.map((item) => {
      if (!item.values?.length) {
        return null;
      }

      if (activeCategory && item.key !== activeCategory) {
        return null;
      }

      return (
        <CollapsibleSection
          key={item.label}
          title={`${item.label} (${item.values?.length ?? 0})`}
          disabled={!item.values?.length}
          // initialOpen={(item.label === 'Top Results' && !!item.values?.length) || activeCategory === item.key}
          initialOpen
          // forceOpen={activeCategory === item.key}
          forceOpen
          hideControl
        >
          <SearchResultsSection
            groupItems={item.key === 'top'}
            items={item.values ?? []}
            query={searchTerm}
            onSelect={onSelect}
            onAskAi={onAskAi}
          />
        </CollapsibleSection>
      );
    });
  }

  return (
    <div className={s.root}>
      <div className={s.totalFoundLabel}>Total results ({totalFound})</div>
      <div className={s.sticky}>
        <SearchCategories
          data={data}
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
          mode={mode}
          onToggleMode={onToggleMode}
        />
      </div>
      {renderContent()}
    </div>
  );
};

function getLabel(key: string) {
  if (key === 'top') {
    return 'Top Results';
  }

  if (key === 'forumThreads') {
    return 'Forum';
  }

  return key;
}
