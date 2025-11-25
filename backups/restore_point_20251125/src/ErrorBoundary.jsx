import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({
            error: error,
            errorInfo: errorInfo
        });
        console.error("Uncaught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-[#020408] text-white flex flex-col items-center justify-center p-8 text-center font-sans">
                    <h1 className="text-4xl font-bold text-red-500 mb-4">System Malfunction</h1>
                    <p className="text-xl text-slate-400 mb-8">The application encountered a critical error.</p>
                    <div className="bg-black/50 p-6 rounded-xl border border-red-500/20 max-w-2xl w-full overflow-auto text-left mb-8">
                        <p className="font-mono text-red-400 mb-2">{this.state.error && this.state.error.toString()}</p>
                        <pre className="font-mono text-xs text-slate-500 whitespace-pre-wrap">
                            {this.state.errorInfo && this.state.errorInfo.componentStack}
                        </pre>
                    </div>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition-colors"
                    >
                        Reboot System
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
