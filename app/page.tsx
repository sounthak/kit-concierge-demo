'use client';
import { useChat} from "@ai-sdk/react";
import { useState } from "react";

export default function Page() {
  const [input, setInput] = useState('');
  const{messages, sendMessage} = useChat();
  return (
    <main className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">Kit concierge</h1>
      {messages.map(m => (
        <div key={m.id} className="mb-3">
          <b>{m.role==='user' ? 'You' : 'Concierge'}:</b>
          {m.parts.map((p,i) => p.type === 'text' ? <span key={i}>{p.text}</span>: null)}
        </div>
      ))}
      <form onSubmit={e => {e.preventDefault(); sendMessage({text: input}); setInput('');}}>
        <input className="w-full border rounded p-2" value={input}
        placeholder="Where are you heading?" onChange={e => setInput(e.target.value)} />
      </form>
    </main>
  );
}