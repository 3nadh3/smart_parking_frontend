import React, { useState, useEffect } from 'react';
import axios from 'axios';

// --- CONFIGURATION ---
const DATA_API_BASE = 'https://smark-parking-backend.onrender.com/api/database/data'; 
const EXEC_API_URL = 'https://smark-parking-backend.onrender.com/api/query'; 

// 1. Ensure your PNG is in the public folder.
const ERD_IMAGE_URL = '/ER_diagram.png'; 
// IF YOU WANT TO USE PDF INSTEAD, UNCOMMENT BELOW AND SEE NOTES:
// const ERD_PDF_URL = '/CPS 541 ER Diagram.pdf';

const tables = ['Customer', 'Vehicle', 'ParkingLot', 'ParkingSpot', 'Staff', 'Booking'];

// --- 1. Sub-Component: Architecture View (Fixed Zoom Logic) ---
const ArchitectureView = () => {
    const [zoom, setZoom] = useState(100); // Percentage
    const [isFitMode, setIsFitMode] = useState(true); // Default to FIT

    const handleZoomIn = () => {
        setIsFitMode(false);
        setZoom(prev => Math.min(prev + 20, 300)); // Max 300%
    };

    const handleZoomOut = () => {
        setIsFitMode(false);
        setZoom(prev => Math.max(prev - 20, 20)); // Min 20%
    };

    const handleReset = () => {
        setIsFitMode(true);
        setZoom(100);
    };

    // Calculate styles based on mode
    const imageStyle = isFitMode 
        ? { 
            // FIT MODE: Constrain to container
            maxWidth: '100%', 
            maxHeight: '100%', 
            width: 'auto', 
            height: 'auto',
            objectFit: 'contain',
            boxShadow: 'none'
          }
        : { 
            // ZOOM MODE: Explicit width, ignore container limits
            width: `${zoom}%`, 
            maxWidth: 'none', 
            maxHeight: 'none',
            boxShadow: '0 4px 10px rgba(0,0,0,0.3)'
          };

    return (
        <div style={styles.viewContent}>
            <div style={styles.flexHeader}>
                <h3>Database Model (EER Diagram)</h3>
                <div style={styles.zoomControls}>
                    <button onClick={handleZoomOut} style={styles.zoomBtn} title="Zoom Out">-</button>
                    <span style={styles.zoomLabel}>
                        {isFitMode ? 'Fit' : `${zoom}%`}
                    </span>
                    <button onClick={handleZoomIn} style={styles.zoomBtn} title="Zoom In">+</button>
                    <button onClick={handleReset} style={styles.resetBtn} title="Fit to Screen">Reset</button>
                </div>
            </div>
            
            {/* Scrollable Container */}
            <div style={styles.imageContainer}>
                <img 
                    src={ERD_IMAGE_URL} 
                    alt="Database ER Diagram" 
                    style={{ ...styles.erdImage, ...imageStyle }} 
                />
            </div>
        </div>
    );
};

// --- 2. Sub-Component: Query Console ---
const QueryConsole = ({ query, setQuery, results, setResults, error, setError }) => {
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const response = await axios.post(EXEC_API_URL, { query });
            if (response.data.status === 'success') {
                setResults(response.data);
            } else {
                setError(response.data.message || 'Unknown error occurred.');
            }
        } catch (err) {
            console.error('API Error:', err.response?.data);
            setError(err.response?.data?.message || 'Server connection failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.viewContent}>
            <h3>Live SQL Execution Tool</h3>
            <p style={styles.note}>Note: Only **SELECT** statements are permitted.</p>
            <form onSubmit={handleSubmit} style={styles.form}>
                <textarea
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Enter your SQL SELECT query here..."
                    style={styles.textarea}
                />
                <button type="submit" disabled={loading} style={styles.execButton}>
                    {loading ? 'Executing...' : 'Execute SQL'}
                </button>
            </form>
            {error && <pre style={styles.error}>{error}</pre>}
            {results && (
                <div style={styles.resultsSection}>
                    <h4>Results ({results.data.length} rows)</h4>
                    <DataTable data={results.data} headers={results.headers} />
                </div>
            )}
        </div>
    );
};

// --- 3. Sub-Component: Database Viewer ---
const DataViewer = () => {
    const [tableData, setTableData] = useState({});
    const [activeTab, setActiveTab] = useState(tables[0]);

    useEffect(() => {
        if (Object.keys(tableData).length > 0) return; 
        const fetchInitialData = async () => {
            const dataPromises = tables.map(async (table) => {
                const response = await axios.get(`${DATA_API_BASE}/${table}`);
                return [table, response.data.data];
            });
            const results = await Promise.all(dataPromises);
            setTableData(Object.fromEntries(results));
        };
        fetchInitialData();
    }, [tableData]);

    return (
        <div style={styles.viewContent}>
            <h3>Schema Data Preview (Top 5 Rows)</h3>
            <div style={styles.tabsContainer}>
                {tables.map(table => (
                    <button 
                        key={table} 
                        style={activeTab === table ? styles.activeTab : styles.tab}
                        onClick={() => setActiveTab(table)}
                    >
                        {table}
                    </button>
                ))}
            </div>
            <div style={styles.tabContent}>
                {tableData[activeTab] && tableData[activeTab].length > 0 ? (
                    <DataTable data={tableData[activeTab]} headers={Object.keys(tableData[activeTab][0])} />
                ) : (
                    <p style={styles.noData}>Loading {activeTab} data (Max 5 rows shown).</p>
                )}
            </div>
        </div>
    );
};

// --- Universal Data Table Renderer ---
const DataTable = ({ data, headers }) => {
    if (!data || data.length === 0) return <p style={styles.noData}>No rows found.</p>;
    return (
        <div style={styles.tableWrapper}>
            <table style={styles.table}>
                <thead>
                    <tr>
                        {headers.map((header) => (
                            <th key={header} style={styles.th}>{header}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {data.map((row, rowIndex) => (
                        <tr key={rowIndex} style={rowIndex % 2 === 0 ? styles.trEven : styles.trOdd}>
                            {headers.map((header) => (
                                <td key={header} style={styles.td}>{row[header] !== null ? String(row[header]) : 'NULL'}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

// --- 4. Main Explorer Component ---
function ExplorerTabs() {
    const [activeView, setActiveView] = useState('Architecture'); 
    
    // Lifted State
    const [consoleQuery, setConsoleQuery] = useState('SELECT BookingID, TimeIn, Status FROM Booking LIMIT 5;');
    const [consoleResults, setConsoleResults] = useState(null);
    const [consoleError, setConsoleError] = useState(null);

    const renderContent = () => {
        switch (activeView) {
            case 'Architecture': return <ArchitectureView />;
            case 'Query Executor': 
                return <QueryConsole 
                    query={consoleQuery} setQuery={setConsoleQuery}
                    results={consoleResults} setResults={setConsoleResults}
                    error={consoleError} setError={setConsoleError}
                />;
            case 'Database Viewer': return <DataViewer />;
            default: return <ArchitectureView />;
        }
    };

    return (
        <div style={styles.appContainer}>
            <header style={styles.header}>
                <h1 style={styles.title}>Smart Parking DB Explorer</h1>
                <nav style={styles.nav}>
                    {['Architecture', 'Query Executor', 'Database Viewer'].map((view) => (
                        <button
                            key={view}
                            onClick={() => setActiveView(view)}
                            style={activeView === view ? styles.activeNavButton : styles.navButton}
                        >
                            {view}
                        </button>
                    ))}
                </nav>
            </header>
            <main style={styles.mainContent}>
                {renderContent()}
            </main>
        </div>
    );
}

// --- Styles ---
const styles = {
    appContainer: { minHeight: '100vh', backgroundColor: '#f0f2f5', fontFamily: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif' },
    
    header: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#2c3e50', color: 'white', padding: '15px 30px', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' },
    title: { fontSize: '1.5em', margin: '0 0 10px 0', whiteSpace: 'nowrap' },
    nav: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
    navButton: { padding: '8px 16px', border: 'none', borderRadius: '4px', backgroundColor: 'rgba(255,255,255,0.1)', color: '#ddd', cursor: 'pointer', transition: 'all 0.2s', fontSize: '0.95em' },
    activeNavButton: { padding: '8px 16px', border: 'none', borderRadius: '4px', backgroundColor: '#3498db', color: 'white', fontWeight: '600', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' },
    
    mainContent: { padding: '20px', maxWidth: '1400px', margin: '0 auto' },
    viewContent: { backgroundColor: 'white', padding: '25px', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', minHeight: '60vh' },
    
    // Zoom Controls
    flexHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: '15px' },
    zoomControls: { display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#eee', padding: '5px', borderRadius: '20px' },
    zoomBtn: { width: '30px', height: '30px', border: 'none', borderRadius: '50%', backgroundColor: '#fff', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' },
    resetBtn: { padding: '5px 10px', border: 'none', borderRadius: '15px', backgroundColor: '#fff', cursor: 'pointer', fontSize: '0.8em' },
    zoomLabel: { fontSize: '0.9em', fontWeight: 'bold', minWidth: '40px', textAlign: 'center' },
    
    // ** CRITICAL CSS FIX FOR CENTERING + SCROLLING **
    imageContainer: { 
        width: '100%', 
        height: 'calc(100vh - 280px)', 
        overflow: 'auto', // Scrollbars appear when content is too big
        border: '1px solid #e0e0e0', 
        borderRadius: '4px', 
        backgroundColor: '#fafafa',
        
        // CSS Grid is the best way to center content that might overflow
        display: 'grid',
        placeItems: 'center', 
    },
    erdImage: { 
        transition: 'width 0.2s ease-out', 
        // When small, grid centers it. When big, grid lets it expand.
    },

    // Forms
    note: { color: '#e74c3c', fontWeight: '600', marginBottom: '10px' },
    form: { display: 'flex', flexDirection: 'column' },
    textarea: { width: '100%', minHeight: '120px', padding: '15px', fontSize: '1em', fontFamily: 'Consolas, monospace', marginBottom: '15px', border: '1px solid #ccc', borderRadius: '4px', resize: 'vertical' },
    execButton: { padding: '12px 24px', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', alignSelf: 'flex-start', fontSize: '1em', fontWeight: 'bold' },
    error: { color: '#721c24', backgroundColor: '#f8d7da', padding: '15px', borderRadius: '4px', marginTop: '15px', border: '1px solid #f5c6cb' },
    
    // Table
    resultsSection: { marginTop: '25px', borderTop: '2px solid #eee', paddingTop: '15px' },
    tableWrapper: { width: '100%', overflowX: 'auto', maxHeight: '500px', overflowY: 'auto', border: '1px solid #ddd', borderRadius: '4px', boxShadow: 'inset 0 0 10px rgba(0,0,0,0.05)' },
    table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.9em', minWidth: '600px' },
    th: { borderBottom: '2px solid #ddd', padding: '12px 15px', textAlign: 'left', backgroundColor: '#f8f9fa', color: '#333', position: 'sticky', top: 0, zIndex: 2, fontWeight: '700' },
    td: { borderBottom: '1px solid #eee', padding: '10px 15px', textAlign: 'left', whiteSpace: 'nowrap', color: '#555' },
    trEven: { backgroundColor: '#ffffff' },
    trOdd: { backgroundColor: '#fdfdfd' },
    noData: { fontStyle: 'italic', color: '#888', padding: '20px', textAlign: 'center' },
    
    // Tabs
    tabsContainer: { display: 'flex', flexWrap: 'wrap', borderBottom: '1px solid #ddd', marginBottom: '0px' },
    tab: { padding: '10px 20px', border: 'none', backgroundColor: '#f1f1f1', cursor: 'pointer', margin: '0 2px 0 0', borderRadius: '5px 5px 0 0', color: '#666' },
    activeTab: { padding: '10px 20px', border: '1px solid #ddd', borderBottom: '1px solid white', backgroundColor: 'white', cursor: 'pointer', margin: '0 2px -1px 0', borderRadius: '5px 5px 0 0', fontWeight: 'bold', color: '#2c3e50', zIndex: 1 },
    tabContent: { border: '1px solid #ddd', borderTop: 'none', padding: '20px', borderRadius: '0 0 5px 5px', backgroundColor: 'white' }
};

export default ExplorerTabs;