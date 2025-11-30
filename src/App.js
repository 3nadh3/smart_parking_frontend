import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Components
import ExplorerTabs from './components/ExplorerTabs'; 
// Note: This replaces QueryTool.js, which is no longer needed.

function App() {
    return (
        <Router>
            <main>
                <Routes>
                    {/* The root path "/" now directly renders the Explorer Tabs component */}
                    <Route path="/" element={<ExplorerTabs />} /> 
                    
                    {/* Fallback to the main tool */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </main>
        </Router>
    );
}

export default App;