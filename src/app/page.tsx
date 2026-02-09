import MapWrapper from '@/components/MapWrapper';
import { getReports, addReport } from './actions';

export default async function Home() {
  // Fetch reports on the server side
  const reports = await getReports();

  return (
    <main className="w-full h-screen overflow-hidden">
      <MapWrapper reports={reports} onAddReport={addReport} />
    </main>   
  );
}
