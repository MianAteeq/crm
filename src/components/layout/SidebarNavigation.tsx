import { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/src/lib/utils';
import {
  buildSidebarNavigation,
  isNavigationRouteActive,
  itemContainsActiveRoute,
  SidebarNavigationItem,
} from './sidebarNavigationConfig';

interface SidebarNavigationProps {
  t: (key: string, params?: any, fallback?: string) => string;
  pathname: string;
  isCollapsed: boolean;
  isRtl: boolean;
  role?: string;
  permissions?: string[];
  features?: string[];
  onNavigate: () => void;
  onExpand: () => void;
}

const OPEN_GROUP_STORAGE_KEY = 'sidebar_open_navigation_group';

export function SidebarNavigation({
  t,
  pathname,
  isCollapsed,
  isRtl,
  role,
  permissions = [],
  features = [],
  onNavigate,
  onExpand,
}: SidebarNavigationProps) {
  const sections = useMemo(() => buildSidebarNavigation(t, isRtl), [t, isRtl]);
  const activeParent = useMemo(() => {
    for (const section of sections) {
      const match = section.items.find((item) => item.children?.length && itemContainsActiveRoute(item, pathname));
      if (match) return match.id;
    }
    return null;
  }, [pathname, sections]);
  const [openGroup, setOpenGroup] = useState<string | null>(() => (
    localStorage.getItem(OPEN_GROUP_STORAGE_KEY)
  ));

  useEffect(() => {
    if (activeParent) setOpenGroup(activeParent);
  }, [activeParent]);

  const isAllowed = (item: SidebarNavigationItem) => {
    const roleAllowed = !item.requiredRoles?.length || Boolean(role && item.requiredRoles.includes(role));
    const permissionAllowed = !item.requiredPermissions?.length
      || item.requiredPermissions.every((permission) => permissions.includes(permission));
    const featureAllowed = !item.feature || features.includes(item.feature);
    return roleAllowed && permissionAllowed && featureAllowed;
  };

  const setExpandedGroup = (id: string | null) => {
    setOpenGroup(id);
    if (id) localStorage.setItem(OPEN_GROUP_STORAGE_KEY, id);
    else localStorage.removeItem(OPEN_GROUP_STORAGE_KEY);
  };

  return (
    <div className="space-y-4 py-2">
      {sections.map((section) => {
        const visibleItems = section.items.filter(isAllowed);
        if (!visibleItems.length) return null;

        return (
          <section key={section.id} aria-labelledby={`sidebar-section-${section.id}`}>
            {!isCollapsed ? (
              <h2
                id={`sidebar-section-${section.id}`}
                className={cn(
                  'mb-2 mt-2 px-3 text-xs font-medium text-[#78716c]',
                  isRtl ? 'text-right' : 'text-left',
                )}
              >
                {section.label}
              </h2>
            ) : (
              <div className="mx-2 my-2 h-px bg-[#e7e5e4]" aria-hidden="true" />
            )}

            <nav aria-label={section.label} className="space-y-0.5">
              {visibleItems.map((item) => {
                const children = item.children?.filter(isAllowed) || [];
                if (children.length) {
                  const isOpen = openGroup === item.id;
                  const isActive = itemContainsActiveRoute(item, pathname);
                  const Icon = item.icon;

                  return (
                    <div key={item.id} className="space-y-0.5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`sidebar-children-${item.id}`}
                        title={isCollapsed ? item.label : undefined}
                        onClick={() => {
                          if (isCollapsed) {
                            onExpand();
                            setExpandedGroup(item.id);
                            return;
                          }
                          setExpandedGroup(isOpen ? null : item.id);
                        }}
                        className={cn(
                          'group relative flex h-9 w-full items-center rounded-lg text-sm font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-1',
                          isCollapsed ? 'justify-center px-2' : 'gap-2.5 px-3',
                          isActive
                            ? 'bg-[#F0FDF4] text-[#166534]'
                            : 'text-[#57534E] hover:bg-[#f5f5f4] hover:text-[#12263A]',
                        )}
                      >
                        <Icon
                          size={17}
                          strokeWidth={1.5}
                          className={cn('shrink-0', isActive ? 'text-[#166534]' : 'text-[#78716c] group-hover:text-[#12263A]')}
                        />
                        {!isCollapsed && (
                          <>
                            <span className={cn('min-w-0 flex-1 truncate', isRtl ? 'text-right' : 'text-left')}>
                              {item.label}
                            </span>
                            {item.badge !== undefined && (
                              <span className="rounded-md bg-[#f5f5f4] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#78716c]">
                                {item.badge}
                              </span>
                            )}
                            <ChevronDown
                              size={14}
                              strokeWidth={1.5}
                              className={cn('shrink-0 text-[#78716c] transition-transform duration-150', isOpen && 'rotate-180')}
                            />
                          </>
                        )}
                        {isCollapsed && <CollapsedTooltip label={item.label} isRtl={isRtl} />}
                      </button>

                      {!isCollapsed && isOpen && (
                        <div
                          id={`sidebar-children-${item.id}`}
                          className={cn(
                            'space-y-0.5 border-slate-200 py-0.5',
                            isRtl ? 'mr-5 border-r pr-3' : 'ml-5 border-l pl-3',
                          )}
                        >
                          {children.map((child) => {
                            const ChildIcon = child.icon;
                            const childActive = isNavigationRouteActive(pathname, child.route);
                            return (
                              <NavLink
                                key={child.id}
                                to={child.route || '#'}
                                onClick={onNavigate}
                                aria-current={childActive ? 'page' : undefined}
                                className={cn(
                                  'flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#166534]',
                                  childActive
                                    ? 'bg-[#F0FDF4] text-[#166534]'
                                    : 'text-[#57534E] hover:bg-[#f5f5f4] hover:text-[#12263A]',
                                )}
                              >
                                <ChildIcon size={15} strokeWidth={1.5} className={childActive ? 'text-[#166534]' : 'text-[#78716c]'} />
                                <span className="min-w-0 flex-1 truncate">{child.label}</span>
                                {child.badge !== undefined && (
                                  <span className="rounded-md bg-[#f5f5f4] px-1.5 py-0.5 font-mono text-[11px]">{child.badge}</span>
                                )}
                              </NavLink>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                if (!item.route) return null;
                const Icon = item.icon;
                const active = isNavigationRouteActive(pathname, item.route);
                return (
                  <NavLink
                    key={item.id}
                    to={item.route}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    title={isCollapsed ? item.label : undefined}
                    className={cn(
                      'group relative flex h-9 items-center rounded-lg text-sm font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-1',
                      isCollapsed ? 'justify-center px-2' : 'gap-2.5 px-3',
                      active
                        ? 'bg-[#166534] text-white'
                        : 'text-[#57534E] hover:bg-[#f5f5f4] hover:text-[#12263A]',
                    )}
                  >
                    <Icon
                      size={17}
                      strokeWidth={1.5}
                      className={cn('shrink-0', active ? 'text-white' : 'text-[#78716c] group-hover:text-[#12263A]')}
                    />
                    {!isCollapsed && (
                      <>
                        <span className={cn('min-w-0 flex-1 truncate', isRtl ? 'text-right' : 'text-left')}>
                          {item.label}
                        </span>
                        {item.badge !== undefined && (
                          <span className={cn(
                            'rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium',
                            active ? 'bg-white/15 text-white' : 'bg-[#f5f5f4] text-[#78716c]',
                          )}>
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                    {isCollapsed && <CollapsedTooltip label={item.label} isRtl={isRtl} />}
                  </NavLink>
                );
              })}
            </nav>
          </section>
        );
      })}
    </div>
  );
}

function CollapsedTooltip({ label, isRtl }: { label: string; isRtl: boolean }) {
  return (
    <span
      role="tooltip"
      className={cn(
        'pointer-events-none absolute top-1/2 z-[130] -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100',
        isRtl ? 'right-[58px]' : 'left-[58px]',
      )}
    >
      {label}
    </span>
  );
}
