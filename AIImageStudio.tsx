
import React, { useState, useRef } from 'react';
import { Sparkles, Image as ImageIcon, Wand2, Download, Camera, Loader2, Maximize2, RefreshCw, Layers } from 'lucide-react';
import { generateImageWithNanoPro, editImageWithNanoFlash } from '../services/geminiService';
import { ImageSize, AspectRatio } from '../types';

const AIImageStudio: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [editingImage, setEditingImage] = useState<string | null>(null);
  const [mode, setMode] = useState<'generate' | 'edit'>('generate');
  
  // Settings for Gemini 3 Pro Image
  const [size, setSize] = useState<ImageSize>('1K');
  const [ratio, setRatio] = useState<AspectRatio>('1:1');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    try {
      if (mode === 'generate') {
        // Need to check if user selected API Key for Gemini 3 Pro Image
        if (typeof window.aistudio !== 'undefined' && !(await window.aistudio.hasSelectedApiKey())) {
          await window.aistudio.openSelectKey();
          // Assume success after dialog
        }
        const img = await generateImageWithNanoPro(prompt, size, ratio);
        setGeneratedImage(img);
      } else if (mode === 'edit' && editingImage) {
        const img = await editImageWithNanoFlash(editingImage, prompt);
        setGeneratedImage(img);
      }
    } catch (error: any) {
      console.error(error);
      alert("Đã có lỗi xảy ra: " + (error.message || "Không thể thực hiện yêu cầu."));
      if (error.message?.includes("Requested entity was not found")) {
        await window.aistudio.openSelectKey();
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setEditingImage(event.target?.result as string);
        setGeneratedImage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const downloadImage = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = `gemini-art-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="glass rounded-[32px] p-8 shadow-sm border border-white/50 text-center">
        <div className="bg-indigo-50 w-20 h-20 rounded-[24px] flex items-center justify-center mx-auto mb-6 text-indigo-600">
          <Sparkles size={40} />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-800 mb-2">Gemini Image Studio</h1>
        <p className="text-slate-500 max-w-md mx-auto">Sáng tạo hình ảnh đỉnh cao và chỉnh sửa thông minh với sức mạnh của Gemini 3 Pro & 2.5 Flash.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="glass rounded-[32px] p-8 shadow-sm border border-white/50">
            <div className="flex bg-slate-100 p-1 rounded-2xl mb-6">
              <button 
                onClick={() => setMode('generate')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${mode === 'generate' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}
              >
                <ImageIcon size={18} />
                Tạo mới
              </button>
              <button 
                onClick={() => setMode('edit')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${mode === 'edit' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}
              >
                <Wand2 size={18} />
                Chỉnh sửa
              </button>
            </div>

            <div className="space-y-6">
              {mode === 'edit' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 ml-2 uppercase">Ảnh gốc</label>
                  {!editingImage ? (
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center cursor-pointer hover:border-indigo-400 transition-all bg-slate-50/50"
                    >
                      <Camera className="mx-auto text-slate-300 mb-2" size={32} />
                      <p className="text-sm text-slate-400 font-medium">Chọn ảnh từ thiết bị</p>
                      <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
                    </div>
                  ) : (
                    <div className="relative rounded-3xl overflow-hidden group">
                      <img src={editingImage} alt="Original" className="w-full h-48 object-cover" />
                      <button 
                        onClick={() => setEditingImage(null)}
                        className="absolute top-2 right-2 p-2 bg-white/80 backdrop-blur shadow-md rounded-full text-rose-500 hover:bg-rose-50 transition-all"
                      >
                        <RefreshCw size={16} />
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 ml-2 uppercase">
                  {mode === 'generate' ? 'Mô tả hình ảnh' : 'Yêu cầu chỉnh sửa'}
                </label>
                <textarea 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={mode === 'generate' ? "VD: Một chú robot trượt ván trên mặt trăng, phong cách cyberpunk..." : "VD: Thêm một con mèo đeo kính đứng cạnh chú robot..."}
                  className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500 transition-all outline-none min-h-[120px] resize-none"
                />
              </div>

              {mode === 'generate' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 ml-2 uppercase">Chất lượng</label>
                    <select 
                      value={size}
                      onChange={(e) => setSize(e.target.value as ImageSize)}
                      className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
                    >
                      <option value="1K">Tiêu chuẩn (1K)</option>
                      <option value="2K">Sắc nét (2K)</option>
                      <option value="4K">Siêu nét (4K)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 ml-2 uppercase">Tỉ lệ</label>
                    <select 
                      value={ratio}
                      onChange={(e) => setRatio(e.target.value as AspectRatio)}
                      className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
                    >
                      <option value="1:1">Vuông 1:1</option>
                      <option value="4:3">Ngang 4:3</option>
                      <option value="16:9">Ngang 16:9</option>
                      <option value="3:4">Dọc 3:4</option>
                      <option value="9:16">Dọc 9:16</option>
                    </select>
                  </div>
                </div>
              )}

              <button 
                onClick={handleGenerate}
                disabled={isGenerating || !prompt || (mode === 'edit' && !editingImage)}
                className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <Sparkles size={20} />
                    {mode === 'generate' ? 'Tạo hình ảnh' : 'Chỉnh sửa ngay'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="glass rounded-[32px] p-8 shadow-sm border border-white/50 h-full flex flex-col">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Maximize2 className="text-indigo-600" size={24} />
              Kết quả sáng tạo
            </h2>
            
            <div className="flex-1 flex items-center justify-center bg-slate-50/50 rounded-3xl border border-dashed border-slate-200 min-h-[400px] overflow-hidden relative group">
              {isGenerating ? (
                <div className="text-center space-y-4">
                  <div className="relative w-24 h-24 mx-auto">
                    <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                  </div>
                  <p className="text-indigo-600 font-bold animate-pulse">Gemini đang "vẽ" ước mơ của bạn...</p>
                </div>
              ) : generatedImage ? (
                <>
                  <img src={generatedImage} alt="AI Generated" className="max-w-full max-h-[600px] object-contain shadow-2xl" />
                  <div className="absolute bottom-6 right-6 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={downloadImage}
                      className="p-4 bg-white shadow-xl rounded-2xl text-indigo-600 hover:bg-indigo-50 active:scale-95 transition-all flex items-center gap-2 font-bold"
                    >
                      <Download size={20} />
                      Tải về
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center text-slate-400 space-y-3 px-8">
                  <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-sm">
                    <Layers size={24} />
                  </div>
                  <p className="font-medium">Chưa có hình ảnh nào được tạo.</p>
                  <p className="text-xs">Hãy nhập mô tả và nhấn nút "Tạo hình ảnh" ở bên trái.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIImageStudio;
