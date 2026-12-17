import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Group from './pages/Group.jsx';
import './App.css';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/g/:id" element={<Group />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
