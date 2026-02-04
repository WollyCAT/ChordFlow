import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Plus, Undo, Trash2, Move, MousePointer2, 
  ZoomIn, ZoomOut, Volume2, VolumeX, Moon, Sun, 
  Sparkles, Music
} from 'lucide-react';
import { linkHorizontal } from 'd3-shape';
import { v4 as uuidv4 } from 'uuid';
import { AnimatePresence } from 'framer-motion';

import { ChordNode } from './components/ChordNode';
import { ChordNode as ChordNodeType, Language, ChordQuality, ViewTransform } from './types';
import { CHORD_COLORS, RING_COLORS, TEXTS } from './constants';
import { analyzeChord, getSuggestions } from './services/musicTheory';
import { audioService } from './services/audioService';
import { getAIChordSuggestions } from './services/geminiService';

export default function App() {
  // --- State ---
  const [nodes, setNodes] = useState<ChordNodeType[]>([]);
  const [view, setView] = useState<ViewTransform>({ x: 0, y: 0, scale: 1 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{ id: string | 'bg', startX: number, startY: number, initialView?: ViewTransform, initialNode?: { x: number, y: number } } | null>(null);
  const [mode, setMode] = useState<'interact' | 'move'>('interact');
  const [inputChord, setInputChord] = useState('');
  const [history, setHistory] = useState<ChordNodeType[][]>([]); // Simple undo stack
  
  // Settings
  const [lang, setLang] = useState<Language>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{ chord: string, explanation: string }[]>([]);

  // Refs
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Helpers ---
  const t = (key: string) => TEXTS[key]?.[lang] || key;

  const saveToHistory = useCallback(() => {
    setHistory(prev => {
      const newHist = [...prev, nodes];
      if (newHist.length > 20) newHist.shift(); // Limit history
      return newHist;
    });
  }, [nodes]);

  const addNode = (name: string, parentId: string | null = null, x?: number, y?: number) => {
    const { root, quality } = analyzeChord(name);
    
    // Auto-position logic
    let posX = x;
    let posY = y;

    if (posX === undefined || posY === undefined) {
      if (parentId) {
        const parent = nodes.find(n => n.id === parentId);
        if (parent) {
          // Find offset based on number of existing children to fan them out
          const siblings = nodes.filter(n => n.parentId === parentId);
          const offsetIndex = siblings.length;
          const spread = 120; // Vertical spread
          posX = parent.x + 200;
          posY = parent.y + (offsetIndex * spread) - ((siblings.length > 0 ? siblings.length * spread / 2 : 0));
          
          // Slight jitter to prevent exact overlap if logic fails
          posY += (Math.random() - 0.5) * 20;
        } else {
           posX = window.innerWidth / 2 - view.x;
           posY = window.innerHeight / 2 - view.y;
        }
      } else {
        posX = window.innerWidth / 2 - view.x;
        posY = window.innerHeight / 2 - view.y;
      }
    }

    const newNode: ChordNodeType = {
      id: uuidv4(),
      name,
      root,
      quality,
      x: posX!,
      y: posY!,
      parentId,
      childrenIds: []
    };

    saveToHistory();
    setNodes(prev => [...prev, newNode]);
    
    if (audioEnabled) {
      audioService.playChord(name);
    }
    
    return newNode;
  };

  const deleteNode = (id: string) => {
    saveToHistory();
    // Recursive delete
    const toDelete = new Set<string>([id]);
    const findChildren = (pid: string) => {
      nodes.filter(n => n.parentId === pid).forEach(child => {
        toDelete.add(child.id);
        findChildren(child.id);
      });
    };
    findChildren(id);
    
    setNodes(prev => prev.filter(n => !toDelete.has(n.id)));
    if (selectedNodeId && toDelete.has(selectedNodeId)) {
      setSelectedNodeId(null);
      setAiSuggestions([]);
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setNodes(previous);
    setHistory(prev => prev.slice(0, prev.length - 1));
  };

  const handleClear = () => {
    saveToHistory();
    setNodes([]);
    setSelectedNodeId(null);
    setAiSuggestions([]);
  };

  // --- Handlers ---
  const handleMouseDown = (e: React.MouseEvent, id?: string) => {
    if (mode === 'move' && !id) {
       // Pan canvas
       setDragState({ 
         id: 'bg', 
         startX: e.clientX, 
         startY: e.clientY, 
         initialView: { ...view } 
       });
       return;
    }

    if (id) {
      e.stopPropagation();
      setSelectedNodeId(id);
      const node = nodes.find(n => n.id === id);
      if (node) {
        setDragState({
          id,
          startX: e.clientX,
          startY: e.clientY,
          initialNode: { x: node.x, y: node.y }
        });
        if (audioEnabled) audioService.playChord(node.name);
        
        // Clear old AI suggestions when switching context
        setAiSuggestions([]); 
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragState) return;

    if (dragState.id === 'bg') {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      setView({
        ...dragState.initialView!,
        x: dragState.initialView!.x + dx,
        y: dragState.initialView!.y + dy
      });
    } else {
      const dx = (e.clientX - dragState.startX) / view.scale;
      const dy = (e.clientY - dragState.startY) / view.scale;
      
      setNodes(prev => prev.map(n => 
        n.id === dragState.id 
          ? { ...n, x: dragState.initialNode!.x + dx, y: dragState.initialNode!.y + dy }
          : n
      ));
    }
  };

  const handleMouseUp = () => {
    setDragState(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey || mode === 'move') {
      const scaleBy = 1.1;
      const direction = e.deltaY > 0 ? 1 / scaleBy : scaleBy;
      const newScale = Math.max(0.1, Math.min(view.scale * direction, 5));
      
      // Zoom towards mouse pointer logic could go here, keeping center for now
      setView(prev => ({ ...prev, scale: newScale }));
    }
  };

  const handleAIRequest = async () => {
    if (!selectedNodeId) return;
    
    // Build chord history for this branch
    const branch: string[] = [];
    let curr = nodes.find(n => n.id === selectedNodeId);
    while (curr) {
      branch.unshift(curr.name);
      curr = nodes.find(n => n.id === curr.parentId);
    }

    setAiLoading(true);
    const suggestions = await getAIChordSuggestions(branch);
    setAiSuggestions(suggestions);
    setAiLoading(false);
  };

  // --- Rendering ---
  const selectedNode = nodes.find(n => n.id === selectedNodeId);
  
  // Calculate suggestions based on selected node (Music Theory)
  const theorySuggestions = selectedNode ? getSuggestions(selectedNode.name) : [];

  // Theme toggle side effect
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Link generator
  const linkGen = linkHorizontal<any, any>()
    .x((d) => d.x)
    .y((d) => d.y);

  // Derive edges
  const edges = nodes
    .filter(n => n.parentId)
    .map(n => {
      const parent = nodes.find(p => p.id === n.parentId);
      if (!parent) return null;
      return { source: parent, target: n };
    })
    .filter((e): e is { source: ChordNodeType; target: ChordNodeType } => e !== null);

  return (
    <div 
      className="w-full h-full relative font-sans overflow-hidden bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 selection:bg-indigo-500/30"
      onMouseUp={handleMouseUp}
      onMouseMove={handleMouseMove}
    >
      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 z-50 flex items-center justify-between px-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
             <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">C#</div>
             <h1 className="text-xl font-bold tracking-tight hidden sm:block">ChordFlow</h1>
          </div>
          
          <div className="h-6 w-px bg-slate-300 dark:bg-slate-700 mx-2 hidden sm:block"></div>

          {/* Tools */}
          <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
            <button 
              onClick={() => setMode('interact')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${mode === 'interact' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'hover:text-indigo-500'}`}
            >
              <MousePointer2 size={16} />
              <span className="hidden md:inline">{t('interact')}</span>
            </button>
            <button 
              onClick={() => setMode('move')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${mode === 'move' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'hover:text-indigo-500'}`}
            >
              <Move size={16} />
              <span className="hidden md:inline">{t('move')}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Input for new progression */}
          <div className="relative group">
            <input 
              type="text" 
              placeholder={t('startPlaceholder')}
              className="w-48 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              value={inputChord}
              onChange={(e) => setInputChord(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && inputChord) {
                  const node = addNode(inputChord, null);
                  setSelectedNodeId(node.id);
                  setInputChord('');
                  setAiSuggestions([]);
                }
              }}
            />
          </div>
          <button 
            onClick={() => {
               if (inputChord) {
                 const node = addNode(inputChord, null);
                 setSelectedNodeId(node.id);
                 setInputChord('');
                 setAiSuggestions([]);
               }
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-1 shadow-md transition-transform active:scale-95"
          >
            <Plus size={16} />
            <span className="hidden md:inline">{t('newProgression')}</span>
          </button>
          
          <button onClick={handleUndo} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md text-slate-500 transition-colors" title="Undo">
            <Undo size={18} />
          </button>
          <button onClick={handleClear} className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 rounded-md transition-colors" title={t('clear')}>
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Main Canvas */}
      <div 
        ref={containerRef}
        className={`w-full h-full cursor-${mode === 'move' ? 'grab' : 'default'} active:cursor-${mode === 'move' ? 'grabbing' : 'default'}`}
        onMouseDown={(e) => handleMouseDown(e)}
        onWheel={handleWheel}
      >
        <div 
          className="w-full h-full transform-gpu transition-transform duration-75 ease-out origin-top-left"
          style={{ 
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`
          }}
        >
          {/* Connections */}
          <svg className="absolute top-0 left-0 w-[5000px] h-[5000px] pointer-events-none overflow-visible z-0">
             {edges.map((edge, i) => (
               <path 
                 key={i}
                 d={linkGen({ source: edge.source, target: edge.target }) || ''}
                 fill="none"
                 stroke={darkMode ? "#475569" : "#cbd5e1"}
                 strokeWidth="2"
                 className="opacity-60"
               />
             ))}
          </svg>

          {/* Nodes */}
          <AnimatePresence>
            {nodes.map(node => (
              <ChordNode 
                key={node.id} 
                node={node} 
                isSelected={selectedNodeId === node.id}
                isDragging={dragState?.id === node.id}
                onMouseDown={handleMouseDown}
                onClick={(id) => setSelectedNodeId(id)}
                onDelete={deleteNode}
                playing={false}
              />
            ))}
          </AnimatePresence>

        </div>
      </div>

      {/* Floating Bottom Right Controls */}
      <div className="absolute bottom-6 right-6 flex flex-col gap-2 z-50">
        <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur rounded-full shadow-lg p-2 flex flex-col gap-2 border border-slate-200 dark:border-slate-700">
           <button onClick={() => setView(v => ({...v, scale: v.scale * 1.2}))} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full"><ZoomIn size={18}/></button>
           <button onClick={() => setView(v => ({...v, scale: v.scale / 1.2}))} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full"><ZoomOut size={18}/></button>
           <button onClick={() => setView({x:0, y:0, scale:1})} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-xs font-bold">1:1</button>
        </div>

        <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur rounded-full shadow-lg p-2 flex flex-col gap-2 border border-slate-200 dark:border-slate-700">
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full">
            {darkMode ? <Sun size={18}/> : <Moon size={18}/>}
          </button>
          <button onClick={() => setLang(l => l === 'en' ? 'zh' : l === 'zh' ? 'ja' : 'en')} className="p-2 w-10 h-10 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-xs font-bold uppercase flex items-center justify-center">
            {lang}
          </button>
          <button onClick={() => setAudioEnabled(!audioEnabled)} className={`p-2 rounded-full ${audioEnabled ? 'text-indigo-500' : 'text-slate-400'}`}>
            {audioEnabled ? <Volume2 size={18}/> : <VolumeX size={18}/>}
          </button>
        </div>
      </div>

      {/* Bottom Suggestion Panel */}
      <div className="absolute bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-4 transition-transform duration-300 z-40 pb-8 sm:pb-4 max-h-[40vh] overflow-y-auto">
         <div className="max-w-6xl mx-auto w-full">
            {!selectedNode ? (
              <div className="flex gap-6 justify-center text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-400"></div> {t('legendMajor')}</div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-indigo-400"></div> {t('legendMinor')}</div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-amber-400"></div> {t('legendDominant')}</div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                 <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                      <Music size={14} />
                      {t('suggestions')} for <span className="text-indigo-600 dark:text-indigo-400 font-bold text-base">{selectedNode.name}</span>
                    </h3>
                    
                    <button 
                      onClick={handleAIRequest}
                      disabled={aiLoading}
                      className="text-xs bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white px-3 py-1.5 rounded-full flex items-center gap-1 hover:opacity-90 disabled:opacity-50"
                    >
                      <Sparkles size={12} />
                      {aiLoading ? t('loading') : t('aiSuggest')}
                    </button>
                 </div>

                 <div className="flex flex-wrap gap-2 items-start">
                    {/* Theory Suggestions */}
                    {theorySuggestions.map((chordName) => {
                      const { quality } = analyzeChord(chordName);
                      const ringColor = RING_COLORS[quality];
                      return (
                        <button
                          key={chordName}
                          onClick={() => addNode(chordName, selectedNode.id)}
                          className="group relative flex flex-col items-center justify-center w-14 h-14 rounded-full border-2 bg-slate-50 dark:bg-slate-800 hover:scale-110 transition-transform shadow-sm"
                          style={{ borderColor: ringColor }}
                        >
                           <span className="font-bold text-sm">{chordName}</span>
                           <span className="absolute -top-1 -right-1 bg-slate-200 dark:bg-slate-700 text-[10px] w-4 h-4 rounded-full flex items-center justify-center group-hover:bg-indigo-500 group-hover:text-white transition-colors">+</span>
                        </button>
                      );
                    })}

                    {/* AI Suggestions */}
                    {aiSuggestions.length > 0 && (
                      <div className="pl-4 ml-4 border-l border-slate-200 dark:border-slate-700 flex gap-2">
                        {aiSuggestions.map((item, idx) => (
                           <button
                           key={idx}
                           onClick={() => addNode(item.chord, selectedNode.id)}
                           className="flex flex-col items-start p-2 rounded-lg border border-fuchsia-200 dark:border-fuchsia-900 bg-fuchsia-50 dark:bg-fuchsia-900/10 hover:bg-fuchsia-100 dark:hover:bg-fuchsia-900/30 transition-colors max-w-[120px]"
                         >
                            <span className="font-bold text-fuchsia-700 dark:text-fuchsia-300 text-sm flex items-center gap-1">
                              <Sparkles size={10} />
                              {item.chord}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight text-left mt-1 line-clamp-2" title={item.explanation}>
                              {item.explanation}
                            </span>
                         </button>
                        ))}
                      </div>
                    )}
                 </div>
              </div>
            )}
         </div>
      </div>
    </div>
  );
}