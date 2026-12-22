import ReactDOM from 'react-dom/client';

import TabSearch from '#components/TabSearch';

import '../../assets/tailwind.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <TabSearch className="h-[420px] w-[600px]" onClose={() => window.close()} />,
);
