import { Bone } from '@/components/common/skeleton';
import bar from '@/components/common/filters/MobileFilterWrapper/MobileFilterWrapper.module.scss';

/**
 * The phone and tablet filter bar (Filters, and the sort) while it loads: its real box (MobileFilterWrapper's root,
 * hidden from 1024px), so the cards below it do not move when the bar appears.
 *
 * MemberInfiniteList shows it until the bar mounts. Do not import it into MembersMobileFilters: that import reordered
 * the app's shared CSS chunks, and the Jobs filter checkboxes lost their 16px size to the base Checkbox (LAB-3658).
 */
export function MembersMobileFilterBarSkeleton() {
  return (
    <div className={bar.root} aria-hidden="true" data-skeleton="mobile-filter-bar">
      <div className={bar.header}>
        <Bone width={74} height={24} shape="pill" sweep />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bone width={50} height={12} sweep />
          <Bone width={81} height={24} shape="pill" sweep />
        </div>
      </div>
    </div>
  );
}
