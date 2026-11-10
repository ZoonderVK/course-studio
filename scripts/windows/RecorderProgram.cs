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
  static async Task Click(Point p){Win.SetCursorPos(p.X,p.Y);await Task.Delay(80);Win.mouse_event(2,0,0,0,UIntPtr.Zero);await Task.Delay(80);Win.mouse_event(4,0,0,0,UIntPtr.Zero);await Task.Delay(80);}
  static void Hotkey(byte key){Win.keybd_event(17,0,0,UIntPtr.Zero);Win.keybd_event(18,0,0,UIntPtr.Zero);Win.keybd_event(key,0,0,UIntPtr.Zero);Win.keybd_event(key,0,2,UIntPtr.Zero);Win.keybd_event(18,0,2,UIntPtr.Zero);Win.keybd_event(17,0,2,UIntPtr.Zero);}
  static async Task Until(Func<bool> ready,string label){var watch=Stopwatch.StartNew();while(!ready()){if(watch.ElapsedMilliseconds>5000)throw new Exception("Timed out waiting for "+label);await Task.Delay(50);}}
  static Task OnUi(Control control,Func<Task> work){var done=new TaskCompletionSource<bool>();control.BeginInvoke(new Action(async()=>{try{System.Threading.SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());await work();done.SetResult(true);}catch(Exception error){done.SetException(error);}}));return done.Task;}
  public static void Run(string folder,Request request){
   Directory.CreateDirectory(folder);var target=new TestTarget();Recorder recorder=null,region=null;RecordingBar bar=null;var trace=new System.Collections.Generic.List<string>();string phase="startup";
   target.Shown+=async(s,e)=>{System.Threading.SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());try{
    await Task.Delay(200);var point=target.PointToScreen(new Point(220,150));Win.SetForegroundWindow(target.Handle);await Click(point);await Until(()=>target.Clicks>0,"target activation");
    if(Win.GetForegroundWindow()!=target.Handle)throw new Exception("Synthetic target did not receive foreground focus");target.Clicks=0;target.Current=Color.Red;target.Refresh();
    recorder=new Recorder(Path.Combine(folder,"window")){Target=target.Handle,AllowOwnWindow=true};recorder.Diagnostic=text=>trace.Add("window: "+text);recorder.Status+=text=>trace.Add(text);
    bar=new RecordingBar{Location=new Point(10,10)};bar.Manual+=recorder.Manual;bar.Pause+=recorder.Pause;bar.Show();bar.Register();Win.SetForegroundWindow(target.Handle);recorder.Start();
    phase="window click";await Task.Delay(200);recorder.Grab();await Click(point);await Until(()=>recorder.Manifest.frames.Count==1,"first window frame");if(target.Clicks!=1)throw new Exception("Injected click did not reach target");
    phase="manual hotkey";Hotkey((byte)Keys.F8);await Until(()=>recorder.Manifest.frames.Count==2,"manual hotkey frame");
    phase="pause hotkey";Hotkey((byte)Keys.F9);await Until(()=>recorder.Paused,"pause");await Click(point);await Task.Delay(250);if(recorder.Manifest.frames.Count!=2)throw new Exception("Pause recorded a click");
    Hotkey((byte)Keys.F9);await Until(()=>!recorder.Paused,"resume");
    phase="drag exclusion";Win.SetCursorPos(point.X,point.Y);Win.mouse_event(2,0,0,0,UIntPtr.Zero);await Task.Delay(80);Win.SetCursorPos(point.X+50,point.Y+40);await Task.Delay(80);Win.mouse_event(4,0,0,0,UIntPtr.Zero);await Task.Delay(250);
    phase="outside exclusion";await Click(new Point(2,2));await Task.Delay(250);string zip=await recorder.Finish();if(recorder.Manifest.frames.Count!=2||recorder.Manifest.frames[0].kind!="click"||recorder.Manifest.frames[1].kind!="manual")throw new Exception("Unexpected window frames");
    var f=recorder.Manifest.frames[0];using(var image=new Bitmap(Path.Combine(recorder.Folder,f.file.Replace('/',Path.DirectorySeparatorChar)))){var pixel=image.GetPixel(f.click.x,f.click.y);if(pixel.R<150||pixel.B>100)throw new Exception("Expected pre-click RED frame, found "+pixel);}
    using(var archive=new ZipArchive(File.OpenRead(zip),ZipArchiveMode.Read))if(archive.GetEntry("recording.json")==null)throw new Exception("Recording ZIP has no manifest");
    bar.Done();bar=null;recorder.Dispose();await Task.Delay(100);
    await OnUi(target,async()=>{phase="region click";var top=target.PointToScreen(new Point(40,40));region=new Recorder(Path.Combine(folder,"region")){Region=new Rectangle(top,new Size(360,220)),AllowOwnWindow=true};region.Diagnostic=text=>trace.Add("region: "+text);region.Status+=text=>trace.Add(text);region.Start();await Task.Delay(200);region.Grab();await Click(new Point(top.X+100,top.Y+100));await Until(()=>region.Manifest.frames.Count==1,"region frame");await region.Finish();if(region.Manifest.frames[0].width!=360||region.Manifest.frames[0].height!=220)throw new Exception("Region capture mismatch");});
    phase="HTTP upload";if(request!=null)await Task.Run(()=>request.Upload(zip));
    File.WriteAllText(Path.Combine(folder,"result.txt"),"PASS: pre-click screenshot, mouse hook, hotkeys/manual, pause, drag/outside exclusion, window and region capture, ZIP and native streamed upload");Environment.ExitCode=0;
   }catch(Exception error){File.WriteAllText(Path.Combine(folder,"result.txt"),"Phase "+phase+"\r\n"+String.Join("\r\n",trace)+"\r\n"+error);Environment.ExitCode=1;}
   finally{target.BeginInvoke(new Action(()=>{if(bar!=null)bar.Done();if(recorder!=null)recorder.Dispose();if(region!=null)region.Dispose();target.Close();}));}};
   Application.Run(target);
  }
 }
}
