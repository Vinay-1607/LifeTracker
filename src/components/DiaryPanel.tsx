
import React, { useState, useRef, useEffect } from 'react';
import { DiaryEntry, DiaryImage } from '../types';
import { compressImage, processSignature } from '../services/imageService';
import { ChevronLeft, ChevronRight, MoreVertical, Image as ImageIcon, PenTool, RotateCcw, Pin } from 'lucide-react';

interface Props {
  currentDate: string;
  entries: Record<string, DiaryEntry>; // key is YYYY-MM-DD
  userSignature: string | null; // base64
  onSaveEntry: (entry: DiaryEntry) => void;
  onSaveSignature: (base64: string | null) => void;
  onDateChange: (date: string) => void;
}

const DiaryPanel: React.FC<Props> = ({ 
  currentDate, 
  entries, 
  userSignature, 
  onSaveEntry, 
  onSaveSignature,
  onDateChange 
}) => {
  const [content, setContent] = useState('');
  const [images, setImages] = useState<DiaryImage[]>([]);
  const [showMenu, setShowMenu] = useState(false);
  const [animationClass, setAnimationClass] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  // Load data when date changes
  useEffect(() => {
    const entry = entries[currentDate];
    setContent(entry ? entry.content : '');
    setImages(entry ? entry.images : []);
    setAnimationClass('');
  }, [currentDate, entries]);

  // Debounced Save
  useEffect(() => {
    const timer = setTimeout(() => {
      onSaveEntry({
        date: currentDate,
        content,
        images
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [content, images, currentDate]);

  const handlePrevDay = () => {
    setAnimationClass('animate-flip-prev');
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 1);
    setTimeout(() => {
        onDateChange(d.toISOString().split('T')[0]);
    }, 200);
  };

  const handleNextDay = () => {
    setAnimationClass('animate-flip-next');
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 1);
    setTimeout(() => {
        onDateChange(d.toISOString().split('T')[0]);
    }, 200);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await compressImage(file, 600);
        const newImage: DiaryImage = {
          id: Date.now().toString(),
          imageBase64: base64,
          rotation: Math.random() * 20 - 10, // Random rotation -10 to 10
          createdAt: Date.now()
        };
        setImages([...images, newImage]);
        setShowMenu(false);
      } catch (err) {
        alert("Failed to upload image.");
      }
    }
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        setIsProcessing(true);
        try {
            const base64 = await processSignature(e.target.files[0]);
            onSaveSignature(base64);
            setShowMenu(false);
        } catch (err) {
            alert("Failed to process signature.");
        } finally {
            setIsProcessing(false);
        }
    }
  };

  const rotateImage = (id: string) => {
      setImages(images.map(img => {
          if (img.id === id) {
              return { ...img, rotation: (img.rotation + 90) % 360 };
          }
          return img;
      }));
  };

  const deleteImage = (id: string) => {
      setImages(images.filter(i => i.id !== id));
  };

  const formattedDate = new Date(currentDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
  });

  const hasSignatureTag = content.includes('($)');

  return (
    <div className={`relative w-full h-full flex flex-col bg-slate-200 perspective-1000 ${animationClass}`}>
      {/* Book Container */}
      <div className="flex-1 m-2 md:m-4 bg-paper rounded-r-3xl rounded-l-md shadow-2xl relative overflow-hidden flex flex-col border-l-8 border-yellow-700/20">
        
        {/* Header / Date */}
        <div className="absolute top-4 right-4 bg-white/50 p-2 border border-yellow-700/30 rounded-lg shadow-sm z-10">
            <div className="text-[10px] uppercase font-bold text-yellow-800 tracking-widest text-right">Date</div>
            <div className="text-sm font-handwriting font-bold text-slate-800">{formattedDate}</div>
        </div>

        {/* 3-Dot Menu */}
        <div className="absolute top-4 left-4 z-20">
            <div className="relative">
                <button 
                    onClick={() => setShowMenu(!showMenu)}
                    className="p-2 text-yellow-900/50 hover:text-yellow-900 hover:bg-yellow-900/10 rounded-full transition"
                >
                    <MoreVertical className="w-5 h-5" />
                </button>
                
                {showMenu && (
                    <div className="absolute top-10 left-0 bg-white rounded-xl shadow-xl border border-slate-100 p-2 w-48 flex flex-col gap-1 z-30">
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-lg text-xs font-medium text-slate-700"
                        >
                            <ImageIcon className="w-4 h-4 text-blue-500" /> Add Photo
                        </button>
                        <button 
                            onClick={() => signatureInputRef.current?.click()}
                            className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-lg text-xs font-medium text-slate-700"
                        >
                            <PenTool className="w-4 h-4 text-purple-500" /> {userSignature ? 'Update' : 'Setup'} Signature
                        </button>
                        {userSignature && (
                            <button 
                                onClick={() => { onSaveSignature(null); setShowMenu(false); }}
                                className="flex items-center gap-2 p-2 hover:bg-red-50 rounded-lg text-xs font-medium text-red-600"
                            >
                                <RotateCcw className="w-4 h-4" /> Reset Signature
                            </button>
                        )}
                        {isProcessing && <div className="text-xs text-center text-slate-400 py-1">Processing...</div>}
                    </div>
                )}
            </div>
            
            <input type="file" ref={fileInputRef} accept="image/*" className="hidden" onChange={handleImageUpload} />
            <input type="file" ref={signatureInputRef} accept="image/*" className="hidden" onChange={handleSignatureUpload} />
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto px-6 py-16 relative">
            {/* Images Layer */}
            {images.map(img => (
                <div 
                    key={img.id}
                    className="relative float-left mr-4 mb-4 p-2 bg-white shadow-lg transition-transform hover:z-10 group"
                    style={{ transform: `rotate(${img.rotation}deg)`, width: '140px' }}
                >
                    {/* Pin Graphic */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-red-500 shadow-sm z-10 border border-red-700"></div>
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-0.5 h-3 bg-slate-400/50 z-0"></div>

                    <img 
                        src={`data:image/jpeg;base64,${img.imageBase64}`} 
                        className="w-full h-auto pointer-events-none"
                        alt="Diary"
                    />
                    
                    {/* Image Controls */}
                    <div className="absolute -bottom-6 left-0 w-full flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 rounded-b py-1">
                        <button onClick={() => rotateImage(img.id)} className="p-1 text-slate-600 hover:text-blue-500"><RotateCcw className="w-3 h-3" /></button>
                        <button onClick={() => deleteImage(img.id)} className="p-1 text-slate-600 hover:text-red-500"><RotateCcw className="w-3 h-3 rotate-45" /></button>
                    </div>
                </div>
            ))}

            {/* Writing Area */}
            <textarea 
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Dear Diary..."
                className="w-full h-full bg-transparent border-none outline-none resize-none font-handwriting text-2xl md:text-3xl text-ink leading-[2rem] diary-lines"
                spellCheck={false}
            />

            {/* Signature Stamp */}
            {hasSignatureTag && userSignature && (
                <div className="mt-8 flex justify-end pr-10">
                    <div className="relative">
                        <img 
                            src={`data:image/png;base64,${userSignature}`} 
                            className="h-20 md:h-24 object-contain -rotate-6 opacity-90 mix-blend-multiply" 
                            alt="Signature"
                        />
                        <div className="absolute bottom-0 right-0 text-[10px] font-mono text-slate-400 opacity-50">Verified</div>
                    </div>
                </div>
            )}
             {hasSignatureTag && !userSignature && (
                <div className="mt-8 text-right text-xs text-red-400 font-sans italic p-2 border border-red-200 border-dashed rounded inline-block float-right">
                    (Upload signature in menu to sign)
                </div>
            )}
        </div>

        {/* Page Navigation */}
        <div className="absolute bottom-0 w-full flex justify-between px-4 py-3 bg-gradient-to-t from-yellow-100/50 to-transparent">
             <button 
                onClick={handlePrevDay}
                className="flex items-center gap-1 text-slate-500 hover:text-slate-800 font-handwriting text-xl"
            >
                <ChevronLeft className="w-5 h-5" /> Prev
            </button>
            <button 
                onClick={handleNextDay}
                className="flex items-center gap-1 text-slate-500 hover:text-slate-800 font-handwriting text-xl"
            >
                Next <ChevronRight className="w-5 h-5" />
            </button>
        </div>

      </div>
    </div>
  );
};

export default DiaryPanel;
