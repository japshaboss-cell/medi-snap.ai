import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Globally patch JSON.stringify to gracefully handle circular structures.
// Third-party scripts (like ads or browser extensions) scanning the React DOM often trigger this crash.
const originalStringify = JSON.stringify;
JSON.stringify = function (value, replacer, space) {
  try {
    return originalStringify(value, replacer, space);
  } catch (error: any) {
    if (error instanceof TypeError && error.message.toLowerCase().includes('circular')) {
      return '"[Circular Reference Omitted]"';
    }
    throw error;
  }
};

interface ErrorBoundaryProps {
  children?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught application error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '24px', fontFamily: 'system-ui, sans-serif', color: '#1f2937', height: '100dvh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ background: '#fef2f2', border: '1px solid #f87171', borderRadius: '12px', padding: '20px' }}>
            <h2 style={{ color: '#dc2626', margin: '0 0 12px 0', fontSize: '20px' }}>App Loading Error</h2>
            <p style={{ margin: '0 0 16px 0', fontSize: '14px', color: '#4b5563' }}>The application encountered an unexpected issue and could not load.</p>
            <pre style={{ background: '#ffffff', border: '1px solid #fca5a5', padding: '12px', borderRadius: '8px', overflowX: 'auto', fontSize: '12px', color: '#7f1d1d' }}>
              {this.state.error?.toString()}
            </pre>
            <button 
              onClick={() => window.location.reload()}
              style={{ marginTop: '20px', padding: '12px 24px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', width: '100%' }}
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
