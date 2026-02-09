'use client';

import dynamic from 'next/dynamic';
import type { Report, ReportType } from '@/lib/database.types';
import AppHeader from './AppHeader';

const MapComponent = dynamic(() => import('./MapComponent'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen flex items-center justify-center bg-gray-100">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading Map...</p>
      </div>
    </div>
  ),
});

interface MapWrapperProps {
  reports: Report[];
  onAddReport: (data: {
    title: string;
    description: string;
    type: ReportType;
    latitude: number;
    longitude: number;
  }) => Promise<{ success: boolean; error?: string }>;
}

export default function MapWrapper({ reports, onAddReport }: MapWrapperProps) {
  return (
    <>
      <AppHeader />
      <MapComponent reports={reports} onAddReport={onAddReport} />
    </>
  );
}
