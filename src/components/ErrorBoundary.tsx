import { Component, type ReactNode } from 'react';

interface State { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error('PartyTime-Fehler:', error);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="rounded-3xl border border-rose-500/40 bg-rose-950/40 p-6 text-center">
          <div className="text-4xl mb-2">😵</div>
          <h2 className="text-xl font-black mb-1">Da ist etwas schiefgelaufen</h2>
          <p className="text-sm text-rose-100/80 mb-4">Keine Sorge – eure Runde und Punkte sind gespeichert. Versuche es erneut oder wechsle das Spiel.</p>
          <p className="text-xs text-rose-200/60 mb-4 font-mono break-all">{this.state.error.message}</p>
          <button className="h-11 px-5 rounded-xl bg-white text-black font-semibold" onClick={() => this.setState({ error: null })}>Erneut versuchen</button>
        </div>
      );
    }
    return this.props.children;
  }
}
