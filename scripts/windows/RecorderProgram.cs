using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Threading.Tasks;
using System.Windows.Forms;
[assembly:System.Reflection.AssemblyTitle("Course Studio Recorder")]
[assembly:System.Reflection.AssemblyVersion("1.4.0.0")]
namespace CourseStudio.Recording {
 static class RecorderProgram {
  [STAThread] static void Main(string[] args){try{try{Win.SetProcessDpiAwarenessContext(new IntPtr(-4));}catch{Win.SetProcessDPIAware();}Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);if((args.Length==2||args.Length==3)&&args[0]=="--self-test"){NativeTest.Run(args[1],args.Length==3?Request.Load(new[]{"--request",args[2]}):null);return;}Application.Run(new RecorderWindow(Request.Load(args)));}catch(Exception error){MessageBox.Show(error.Message,"Course Studio Recorder",MessageBoxButtons.OK,MessageBoxIcon.Error);Environment.ExitCode=1;}}
 }
 sealed class TestTarget : Form {
  public Color Current=Color.Red;public int Clicks;public TestTarget(){Text="Course Studio capture test";StartPosition=FormStartPosition.Manual;Location=new Point(200,180);Size=new Size(600,400);TopMost=true;DoubleBuffered=true;MouseDown+=(s,e)=>{Clicks++;Current=Clicks==1?Color.Blue:Color.Green;Invalidate();};}
  protected override void OnPaint(PaintEventArgs e){e.Graphics.Clear(Current);}
 }
 static class NativeTest {
  static void Click(Point p){Win.SetCursorPos(p.X,p.Y);Win.mouse_event(2,0,0,0,UIntPtr.Zero);Win.mouse_event(4,0,0,0,UIntPtr.Zero);}
  static void Hotkey(byte key){Win.keybd_event(17,0,0,UIntPtr.Zero);Win.keybd_event(18,0,0,UIntPtr.Zero);Win.keybd_event(key,0,0,UIntPtr.Zero);Win.keybd_event(key,0,2,UIntPtr.Zero);Win.keybd_event(18,0,2,UIntPtr.Zero);Win.keybd_event(17,0,2,UIntPtr.Zero);}
  public static void Run(string folder,Request request){Directory.CreateDirectory(folder);var target=new TestTarget();var timer=new Timer{Interval=300};Recorder recorder=null,region=null;RecordingBar bar=null;var trace=new System.Collections.Generic.List<string>();int phase=0;Point point=Point.Empty;target.Shown+=(s,e)=>{try{point=target.PointToScreen(new Point(220,150));recorder=new Recorder(Path.Combine(folder,"window")){Target=target.Handle,AllowOwnWindow=true};bar=new RecordingBar{Location=new Point(10,10)};bar.Manual+=recorder.Manual;bar.Pause+=recorder.Pause;bar.Show();bar.Register();Win.SetForegroundWindow(target.Handle);Click(point);timer.Start();}catch(Exception error){File.WriteAllText(Path.Combine(folder,"result.txt"),error.ToString());Environment.ExitCode=1;target.Close();}};
   timer.Tick+=async(s,e)=>{try{switch(phase++){
    case 0:if(Win.GetForegroundWindow()!=target.Handle)throw new Exception("Synthetic target did not receive foreground focus");target.Clicks=0;target.Current=Color.Red;target.Refresh();recorder.Start();recorder.Grab();break;
    case 1:Click(point);break;
    case 2:if(target.Clicks<1)throw new Exception("Injected click did not reach the test window");Hotkey((byte)Keys.F8);break;
    case 3:Hotkey((byte)Keys.F9);break;
    case 4:if(!recorder.Paused)throw new Exception("Pause hotkey did not activate");Click(point);break;
    case 5:Hotkey((byte)Keys.F9);break;
    case 6:Win.SetCursorPos(point.X,point.Y);Win.mouse_event(2,0,0,0,UIntPtr.Zero);Win.SetCursorPos(point.X+50,point.Y+40);Win.mouse_event(4,0,0,0,UIntPtr.Zero);break;
    case 7:Click(new Point(2,2));break;
    case 8:timer.Stop();string zip=await recorder.Finish();if(recorder.Manifest.frames.Count!=2||recorder.Manifest.frames[0].kind!="click"||recorder.Manifest.frames[1].kind!="manual")throw new Exception("Window capture count: "+recorder.Manifest.frames.Count);var f=recorder.Manifest.frames[0];using(var image=new Bitmap(Path.Combine(recorder.Folder,f.file.Replace('/',Path.DirectorySeparatorChar)))){var pixel=image.GetPixel(f.click.x,f.click.y);if(pixel.R<150||pixel.B>100)throw new Exception("Expected pre-click RED frame, found "+pixel);}using(var archive=new ZipArchive(File.OpenRead(zip),ZipArchiveMode.Read))if(archive.GetEntry("recording.json")==null)throw new Exception("Recording ZIP has no manifest");bar.Done();bar=null;recorder.Dispose();Win.SetForegroundWindow(target.Handle);var top=target.PointToScreen(new Point(40,40));region=new Recorder(Path.Combine(folder,"region")){Region=new Rectangle(top,new Size(360,220)),AllowOwnWindow=true};region.Diagnostic=text=>trace.Add(text);region.Status+=text=>trace.Add(text);var recorded=new TaskCompletionSource<bool>();region.Count+=count=>recorded.TrySetResult(true);region.Start();await Task.Delay(250);region.Grab();var hit=new Point(top.X+100,top.Y+100);trace.Add("Injecting region click "+hit);Click(hit);await Task.WhenAny(recorded.Task,Task.Delay(5000));if(!recorded.Task.IsCompleted)throw new Exception("Region click did not save: "+String.Join("; ",trace));await region.Finish();if(region.Manifest.frames.Count!=1||region.Manifest.frames[0].width!=360||region.Manifest.frames[0].height!=220)throw new Exception("Region capture mismatch");region.Dispose();if(request!=null)await Task.Run(()=>request.Upload(zip));File.WriteAllText(Path.Combine(folder,"result.txt"),"PASS: pre-click screenshot, mouse hook, hotkeys/manual, pause, drag/outside exclusion, window and region capture, ZIP and native streamed upload");Environment.ExitCode=0;target.Close();break;
   }}catch(Exception error){timer.Stop();if(bar!=null)bar.Done();if(recorder!=null)recorder.Dispose();if(region!=null)region.Dispose();File.WriteAllText(Path.Combine(folder,"result.txt"),"Phase "+phase+", window frames "+(recorder==null?-1:recorder.Manifest.frames.Count)+", region frames "+(region==null?-1:region.Manifest.frames.Count)+"\r\n"+error.ToString());Environment.ExitCode=1;target.Close();}};
   Application.Run(target);timer.Dispose();
  }
 }
}
