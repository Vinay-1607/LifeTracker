
import React, { useRef, useState } from 'react';
import { GalleryItem } from '../types';
import { Camera, Image as ImageIcon, Gavel, X, Loader2, Trash2 } from 'lucide-react';
import { getTrueJudgeVerdict } from '../services/geminiService';

interface Props {
  items: GalleryItem[];
  onAdd: (item: GalleryItem) => void;
  onUpdate: (item: GalleryItem) => void;
  onDelete: (id: string) => void;
}

const GalleryPanel: React.FC<Props> = ({ items, onAdd, onUpdate, onDelete }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [isJudging, setIsJudging] = useState(false);
  const [question, setQuestion] = useState('');

  // Helper to compress image before saving to avoid localStorage limits
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800; // Limit size
          const scaleSize = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scaleSize;
          
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          // Compress to JPEG 0.7 quality
          resolve(canvas.toDataURL('image/jpeg', 0.7).split(',')[1]);
        };
      };
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await compressImage(file);
        const newItem: GalleryItem = {
          id: Date.now().toString(),
          date: new Date().toISOString(),
          imageBase64: base64,
          userQuestion: '',
          judgeVerdict: ''
        };
        onAdd(newItem);
      } catch (err) {
        alert("Failed to process image.");
      }
    }
  };

  const handleJudge = async () => {
    if (!selectedItem || !question.trim()) return;
    
    setIsJudging(true);
    // Update question locally first
    const updated = { ...selectedItem, userQuestion: question };
    onUpdate(updated);

    try {
      const verdict = await getTrueJudgeVerdict(selectedItem.imageBase64, question);
      onUpdate({ ...updated, judgeVerdict: verdict });
      setSelectedItem({ ...updated, judgeVerdict: verdict });
    } catch (e) {
      alert("The Judge is currently unavailable.");
    } finally {
      setIsJudging(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Upload Header */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-slate-900">My Gallery</h2>
        <button 
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md hover:bg-slate-800 transition"
        >
          <Camera className="w-4 h-4" />
          Upload
        </button>
        <input 
          type="file" 
          ref={fileInputRef} 
          accept="image/*" 
          className="hidden" 
          onChange={handleFileSelect}
        />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-2">
        {items.length === 0 && (
          <div className="col-span-3 text-center py-10 text-slate-400 text-xs">
            <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-30" />
            Upload a photo to get judged.
          </div>
        )}
        {items.map(item => (
          <div 
            key={item.id} 
            onClick={() => { setSelectedItem(item); setQuestion(item.userQuestion || ''); }}
            className="aspect-square bg-slate-100 rounded-lg overflow-hidden cursor-pointer relative group border border-slate-200"
          >
            <img 
              src={`data:image/jpeg;base64,${item.imageBase64}`} 
              className="w-full h-full object-cover" 
              alt="User upload" 
            />
            {item.judgeVerdict && (
              <div className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full">
                <Gavel className="w-3 h-3" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal / Detail View */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm max-h-[90vh] overflow-y-auto flex flex-col relative">
            <button 
              onClick={() => setSelectedItem(null)}
              className="absolute top-2 right-2 p-2 bg-black/20 hover:bg-black/40 rounded-full text-white z-10"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Image */}
            <div className="w-full aspect-square bg-slate-100 relative">
              <img 
                src={`data:image/jpeg;base64,${selectedItem.imageBase64}`} 
                className="w-full h-full object-contain"
                alt="Detail" 
              />
            </div>

            {/* Interactions */}
            <div className="p-4 space-y-4">
              <div className="flex justify-between items-center text-xs text-slate-400">
                <span>{new Date(selectedItem.date).toLocaleDateString()}</span>
                <button 
                  onClick={() => { onDelete(selectedItem.id); setSelectedItem(null); }}
                  className="text-red-400 flex items-center gap-1 hover:text-red-600"
                >
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              </div>

              {!selectedItem.judgeVerdict ? (
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">Ask the Judge</label>
                  <textarea 
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="e.g., 'Is my form correct?' or 'Rate this meal.'"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-red-500"
                    rows={3}
                  />
                  <button 
                    onClick={handleJudge}
                    disabled={isJudging || !question.trim()}
                    className="w-full bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 transition flex items-center justify-center gap-2 shadow-lg shadow-red-200"
                  >
                    {isJudging ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Gavel className="w-4 h-4" /> JUDGE ME</>}
                  </button>
                </div>
              ) : (
                <div className="space-y-3 animate-in slide-in-from-bottom-4 duration-500">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <p className="text-xs text-slate-400 font-bold mb-1">YOU ASKED:</p>
                    <p className="text-sm text-slate-800 italic">"{selectedItem.userQuestion}"</p>
                  </div>
                  <div className="bg-red-50 p-4 rounded-xl border border-red-100 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                      <Gavel className="w-16 h-16 text-red-600" />
                    </div>
                    <p className="text-xs text-red-600 font-bold mb-2 uppercase tracking-widest">The Verdict</p>
                    <p className="text-sm text-slate-900 font-medium leading-relaxed">
                      {selectedItem.judgeVerdict}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GalleryPanel;
