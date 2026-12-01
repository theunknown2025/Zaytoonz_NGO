import Link from 'next/link';
import { ChevronRightIcon } from '@heroicons/react/24/outline';

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export default function ApplicationsBreadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-gray-600">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1 min-w-0">
              {index > 0 && <ChevronRightIcon className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="font-medium text-[#556B2F] hover:text-[#4a5d2a] hover:underline truncate"
                >
                  {item.label}
                </Link>
              ) : (
                <span className={`truncate ${isLast ? 'font-medium text-gray-900' : ''}`}>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
