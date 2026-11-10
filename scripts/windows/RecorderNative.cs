using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
namespace CourseStudio.Recording {
 static class Win {
  [StructLayout(LayoutKind.Sequential)] public struct Point {public int x,y;}
  [StructLayout(LayoutKind.Sequential)] public struct Rect {public int left,top,right,bottom;public Rectangle Bounds {get{return Rectangle.FromLTRB(left,top,right,bottom);}}}
  [StructLayout(LayoutKind.Sequential)] public struct Mouse {public Point pt;public uint mouseData,flags,time;public IntPtr extra;}
  public delegate IntPtr Hook(int n,IntPtr w,IntPtr l);public delegate bool EnumProc(IntPtr h,IntPtr p);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc proc,IntPtr p);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h,StringBuilder text,int length);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h,out Rect rect);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h,int attr,out Rect rect,int size);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetWindowDisplayAffinity(IntPtr h,uint affinity);
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr context);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(Point p);
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h,uint flags);
  [DllImport("user32.dll")] public static extern IntPtr SetWindowsHookEx(int id,Hook hook,IntPtr module,uint thread);
  [DllImport("user32.dll")] public static extern bool UnhookWindowsHookEx(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr CallNextHookEx(IntPtr h,int n,IntPtr w,IntPtr l);
  [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] public static extern IntPtr GetModuleHandle(string name);
  [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr h,int id,uint modifiers,uint key);
  [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr h,int id);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags,uint x,uint y,uint data,UIntPtr extra);
  [DllImport("user32.dll")] public static extern void keybd_event(byte key,byte scan,uint flags,UIntPtr extra);
  public static Rectangle Bounds(IntPtr h){Rect r;if(!IsWindow(h)||IsIconic(h)||!IsWindowVisible(h))return Rectangle.Empty;try{if(DwmGetWindowAttribute(h,9,out r,Marshal.SizeOf(typeof(Rect)))==0)return r.Bounds;}catch{}return GetWindowRect(h,out r)?r.Bounds:Rectangle.Empty;}
  public static string Title(IntPtr h){var s=new StringBuilder(512);GetWindowText(h,s,s.Capacity);return s.ToString();}
  public static void Exclude(Form form){try{SetWindowDisplayAffinity(form.Handle,0x11);}catch{}}
 }
 public sealed class ClickPoint {public int x,y;}
 public sealed class Frame {public string id,file,kind,label,sha256;public int width,height;public ClickPoint click;}
 public sealed class RecordingManifest {public string format="course-studio-recording";public int version=1;public List<Frame> frames=new List<Frame>();}
 sealed class Captured : IDisposable {
  public Bitmap image;public Rectangle bounds,windowBounds;public DateTime at;int references=1;
  public Captured Retain(){Interlocked.Increment(ref references);return this;}
  public void Dispose(){if(Interlocked.Decrement(ref references)==0)image.Dispose();}
 }
 sealed class Pending : IDisposable {public Captured frame;public Rectangle bounds;public Point point;public DateTime time;public bool dragged;public void Dispose(){if(frame!=null){frame.Dispose();frame=null;}}}
 sealed class Recorder : IDisposable {
  public readonly string Folder;public readonly RecordingManifest Manifest=new RecordingManifest();public bool Paused;public bool Running {get;private set;}public bool AllowOwnWindow;public Action<string> Diagnostic;public event Action<string> Status;public event Action<int> Count;public Rectangle Region,Exclusion;public IntPtr Target;
  Captured latest;Pending pending;IntPtr hook;Win.Hook callback;System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer();Task saves=Task.FromResult(0);int queued=0,sequence=0;readonly object gate=new object();string failure="";
  public Recorder(string folder){Folder=folder;Directory.CreateDirectory(Path.Combine(folder,"frames"));timer.Interval=65;timer.Tick+=(s,e)=>{if(Running&&!Paused)Grab();};}
  void Tell(string text){var fn=Status;if(fn!=null)fn(text);}
  public static bool ValidBounds(Rectangle r){return r.Width>=64&&r.Height>=64&&r.Width<=16384&&r.Height<=16384&&(long)r.Width*r.Height<=32000000;}
  public Rectangle CaptureBounds {get{return Target==IntPtr.Zero?Region:Win.Bounds(Target);}}
  bool TargetVisible(){if(Target==IntPtr.Zero)return true;uint expected,actual;Win.GetWindowThreadProcessId(Target,out expected);Win.GetWindowThreadProcessId(Win.GetForegroundWindow(),out actual);return expected==actual;}
  public void Start(){if(Diagnostic!=null)Diagnostic("start thread "+Thread.CurrentThread.ManagedThreadId);if(!ValidBounds(CaptureBounds))throw new Exception("Выберите область от 64 px, не больше 32 миллионов пикселей.");SaveManifest();Running=true;Grab();callback=OnMouse;hook=Win.SetWindowsHookEx(14,callback,Win.GetModuleHandle(null),0);if(hook==IntPtr.Zero){Running=false;throw new Exception("Не удалось включить обработку мыши. Проверьте ограничения Windows.");}timer.Start();}
  bool TargetCurrent(Captured frame){if(Target==IntPtr.Zero)return Region==frame.bounds;Win.Rect r;return Win.IsWindowVisible(Target)&&!Win.IsIconic(Target)&&Win.GetWindowRect(Target,out r)&&r.Bounds==frame.windowBounds&&TargetVisible();}
  public void Grab(){if(!Running)return;var r=CaptureBounds;if(!ValidBounds(r)||!TargetVisible()){Tell("Окно должно быть открыто и находиться на переднем плане.");return;}try{Win.Rect raw;var window=Target!=IntPtr.Zero&&Win.GetWindowRect(Target,out raw)?raw.Bounds:Rectangle.Empty;var image=new Bitmap(r.Width,r.Height,PixelFormat.Format32bppRgb);try{using(var g=Graphics.FromImage(image))g.CopyFromScreen(r.Location,Point.Empty,r.Size,CopyPixelOperation.SourceCopy);}catch{image.Dispose();throw;}var old=latest;latest=new Captured{image=image,bounds=r,windowBounds=window,at=DateTime.UtcNow};if(old!=null)old.Dispose();}catch(Exception){Tell("Не удалось снять окно. Откройте его и возобновите запись.");}}
  // Keep the global mouse hook free of GDI copies, window messaging and disk I/O.
  // Frames are immutable and retained until the sequential PNG writer releases them.
  IntPtr OnMouse(int n,IntPtr w,IntPtr l){if(n>=0&&Running&&!Paused){try{var m=(Win.Mouse)Marshal.PtrToStructure(l,typeof(Win.Mouse));var p=new Point(m.pt.x,m.pt.y);int message=w.ToInt32();if(Diagnostic!=null&&message!=0x0200)Diagnostic("thread "+Thread.CurrentThread.ManagedThreadId+" message "+message.ToString("X")+" pending "+(pending!=null));if(message==0x0201){if(pending!=null)pending.Dispose();pending=null;var frame=latest;if(!AllowOwnWindow&&Exclusion.Contains(p)||frame==null||DateTime.UtcNow-frame.at>TimeSpan.FromMilliseconds(500)||!frame.bounds.Contains(p)||!TargetCurrent(frame))return Win.CallNextHookEx(hook,n,w,l);pending=new Pending{frame=frame.Retain(),bounds=frame.bounds,point=p,time=DateTime.UtcNow};if(Diagnostic!=null)Diagnostic("down "+p+" bounds "+frame.bounds+" age "+(DateTime.UtcNow-frame.at).TotalMilliseconds);}
   else if(message==0x0200&&pending!=null){if(Math.Abs(p.X-pending.point.X)>SystemInformation.DragSize.Width||Math.Abs(p.Y-pending.point.Y)>SystemInformation.DragSize.Height)pending.dragged=true;}
   else if(message==0x0202&&pending!=null){var item=pending;pending=null;if(Diagnostic!=null)Diagnostic("up "+p+" dragged "+item.dragged);if(!item.dragged&&DateTime.UtcNow-item.time<TimeSpan.FromSeconds(5)&&item.bounds.Contains(p)&&Math.Abs(p.X-item.point.X)<=SystemInformation.DragSize.Width&&Math.Abs(p.Y-item.point.Y)<=SystemInformation.DragSize.Height)Enqueue(item.frame,new ClickPoint{x=item.point.X-item.bounds.X,y=item.point.Y-item.bounds.Y},"");else item.Dispose();}
  }catch(Exception){Tell("Не удалось записать нажатие. Сделайте ручной кадр.");}}return Win.CallNextHookEx(hook,n,w,l);}
  public void Manual(){if(!Running)return;Grab();var frame=latest;if(frame==null||DateTime.UtcNow-frame.at>TimeSpan.FromSeconds(2)){Tell("Не удалось сделать кадр. Откройте выбранное окно.");return;}Enqueue(frame.Retain(),null,"");}
  public void Pause(){if(!Running)return;Paused=!Paused;if(pending!=null){pending.Dispose();pending=null;}Tell(Paused?"Пауза — нажатия не записываются.":"Запись продолжается.");if(!Paused)Grab();}
  void Enqueue(Captured frame,ClickPoint point,string label){var image=frame.image;lock(gate){if(sequence>=500||queued>=3){frame.Dispose();Paused=true;Tell(sequence>=500?"Достигнут предел 500 кадров. Завершите запись.":"Кадры ещё сохраняются. Запись приостановлена; возобновите через секунду.");return;}queued++;int number=++sequence;saves=saves.ContinueWith(_=>{try{string relative="frames/"+number.ToString("D4")+".png",path=Path.Combine(Folder,relative.Replace('/',Path.DirectorySeparatorChar));using(var output=new FileStream(path+".part",FileMode.CreateNew,FileAccess.Write,FileShare.None)){image.Save(output,ImageFormat.Png);output.Flush(true);}File.Move(path+".part",path);if(new FileInfo(path).Length>25L*1048576)throw new Exception("Кадр больше 25 МБ. Уменьшите область записи.");string hash;using(var sha=SHA256.Create())using(var input=File.OpenRead(path))hash=BitConverter.ToString(sha.ComputeHash(input)).Replace("-","").ToLowerInvariant();lock(gate){Manifest.frames.Add(new Frame{id=Guid.NewGuid().ToString(),file=relative,kind=point==null?"manual":"click",label=label??"",width=image.Width,height=image.Height,click=point,sha256=hash});}SaveManifest();var fn=Count;if(fn!=null)fn(Manifest.frames.Count);}catch(Exception e){failure=e.Message;Paused=true;Tell("Ошибка сохранения: "+e.Message);}finally{frame.Dispose();lock(gate)queued--; }},TaskScheduler.Default);}}
  void SaveManifest(){string path=Path.Combine(Folder,"recording.json"),temp=path+".part";var bytes=new UTF8Encoding(false).GetBytes(new JavaScriptSerializer().Serialize(Manifest));using(var f=new FileStream(temp,FileMode.Create,FileAccess.Write,FileShare.None)){f.Write(bytes,0,bytes.Length);f.Flush(true);}if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);}
  public Task<string> Finish(){Running=false;timer.Stop();if(hook!=IntPtr.Zero){Win.UnhookWindowsHookEx(hook);hook=IntPtr.Zero;}if(pending!=null){pending.Dispose();pending=null;}Task waiting;lock(gate)waiting=saves;return waiting.ContinueWith(_=>{if(!String.IsNullOrEmpty(failure))throw new Exception(failure+" Черновик сохранён.");if(Manifest.frames.Count==0)throw new Exception("Нет записанных кадров.");SaveManifest();string file=Path.Combine(Folder,"recording.course-recording.zip");if(File.Exists(file))File.Delete(file);using(var output=new FileStream(file,FileMode.CreateNew))using(var zip=new ZipArchive(output,ZipArchiveMode.Create)){foreach(string path in new[]{Path.Combine(Folder,"recording.json")})Add(zip,path,"recording.json");foreach(var frame in Manifest.frames)Add(zip,Path.Combine(Folder,frame.file.Replace('/',Path.DirectorySeparatorChar)),frame.file);}return file;},TaskScheduler.Default);}
  public static void Add(ZipArchive zip,string path,string name){var entry=zip.CreateEntry(name,CompressionLevel.Fastest);using(var input=File.OpenRead(path))using(var output=entry.Open())input.CopyTo(output);}
  public void Dispose(){Running=false;timer.Stop();timer.Dispose();if(hook!=IntPtr.Zero){Win.UnhookWindowsHookEx(hook);hook=IntPtr.Zero;}if(latest!=null){latest.Dispose();latest=null;}if(pending!=null){pending.Dispose();pending=null;}}
 }
}
