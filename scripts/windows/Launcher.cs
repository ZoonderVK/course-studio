using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text;
using System.Windows.Forms;
[assembly: System.Reflection.AssemblyTitle("Course Studio")]
[assembly: System.Reflection.AssemblyVersion("1.3.0.0")]
namespace CourseStudio {
 static class Program {
  [STAThread] static void Main(string[] args) { Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false); Application.Run(new StudioWindow(Array.IndexOf(args,"--self-test")>=0)); }
 }
 sealed class StudioWindow : Form {
  readonly string home=Path.GetDirectoryName(System.Reflection.Assembly.GetExecutingAssembly().Location);
  readonly bool selfTest; string workspace; Process child; bool exitAfter=false; volatile bool client=false,ready=false; string url="";
  Label status=new Label(); TextBox log=new TextBox(); Button start=new Button(),setup=new Button(),open=new Button(),stop=new Button();
  public StudioWindow(bool test) {
   Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
   selfTest=test; Text="Course Studio"; Size=new Size(680,440); MinimumSize=new Size(580,380); StartPosition=FormStartPosition.CenterScreen; BackColor=Color.FromArgb(247,248,250); Font=new Font("Segoe UI",10);
   var title=new Label {Text="Course Studio",Font=new Font("Segoe UI",23,FontStyle.Bold),ForeColor=Color.FromArgb(90,66,159),AutoSize=true,Location=new Point(22,16)};
   status.Text="Готов к запуску";status.SetBounds(24,75,610,48);status.Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right;
   start.Text="Запустить";setup.Text="Папка курсов";open.Text="Открыть в браузере";stop.Text="Остановить";
   var buttons=new FlowLayoutPanel {Location=new Point(20,128),Size=new Size(625,52),Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right};
   foreach(var b in new Button[]{start,setup,open,stop}) { b.AutoSize=true;b.Height=38;b.Padding=new Padding(8,5,8,5);b.FlatStyle=FlatStyle.Flat;buttons.Controls.Add(b); }
   start.BackColor=Color.FromArgb(117,96,211);start.ForeColor=Color.White;open.Enabled=false;stop.Enabled=false;
   log.Multiline=true;log.ReadOnly=true;log.ScrollBars=ScrollBars.Vertical;log.BackColor=Color.White;log.Font=new Font("Consolas",9);log.SetBounds(24,190,610,190);log.Anchor=AnchorStyles.Top|AnchorStyles.Bottom|AnchorStyles.Left|AnchorStyles.Right;
   Controls.AddRange(new Control[]{title,status,buttons,log});
   start.Click+=(s,e)=>Run(false);setup.Click+=(s,e)=>{if(SelectWorkspace())Run(false);};open.Click+=(s,e)=>{if(url.Length>0)Process.Start(new ProcessStartInfo(url){UseShellExecute=true});};stop.Click+=(s,e)=>Shutdown();
   Shown+=(s,e)=>{if(selfTest)Hide();var args=Environment.GetCommandLineArgs();for(int i=1;i+1<args.Length;i++)if(args[i]=="--workspace")workspace=args[i+1];if(String.IsNullOrEmpty(workspace)){if(selfTest)workspace=home;else{string profile=Profile();if(File.Exists(profile))workspace=File.ReadAllText(profile,Encoding.UTF8).Trim();if(String.IsNullOrEmpty(workspace)&&!SelectWorkspace()){Close();return;}}}Run(false);};FormClosing+=(s,e)=>{if(child!=null&&!child.HasExited){e.Cancel=true;exitAfter=true;Shutdown();}};
  }
  string Profile(){using(var hash=System.Security.Cryptography.SHA256.Create()){string key=BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(home.ToLowerInvariant()))).Replace("-","").Substring(0,16);return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CourseStudio","launcher-"+key+".txt");}}
  bool SelectWorkspace(){using(var dialog=new FolderBrowserDialog()){dialog.Description="Выберите папку исходников курсов и файлов. Для совместной работы выберите общую сетевую папку.";dialog.ShowNewFolderButton=true;if(!String.IsNullOrEmpty(workspace))dialog.SelectedPath=workspace;if(dialog.ShowDialog(this)!=DialogResult.OK)return false;workspace=dialog.SelectedPath;string path=Profile();Directory.CreateDirectory(Path.GetDirectoryName(path));File.WriteAllText(path,workspace,Encoding.UTF8);return true;}}
  static string Quote(string s) {
   var result=new StringBuilder();result.Append('"');int slashes=0;
   foreach(char c in s){if(c=='\\'){slashes++;continue;}if(c=='"'){result.Append('\\',slashes*2+1);result.Append(c);}else{result.Append('\\',slashes);result.Append(c);}slashes=0;}
   result.Append('\\',slashes*2);result.Append('"');return result.ToString();
  }
  void OnUi(Action action) { if(!IsDisposed&&IsHandleCreated)BeginInvoke(action); }
  void Line(string value) {
   if(String.IsNullOrEmpty(value))return;
   if(value.StartsWith("COURSE_STUDIO_READY "))ready=true;if(value.StartsWith("COURSE_STUDIO_CLIENT "))client=true;
   OnUi(()=>{
    if(value.StartsWith("COURSE_STUDIO_READY ")){ready=true;url=value.Substring(20);status.Text="Конструктор работает: "+url;open.Enabled=true;if(selfTest)Shutdown();return;}
    if(value.StartsWith("COURSE_STUDIO_CLIENT ")){client=true;url=value.Substring(21);return;}
    log.AppendText(value+Environment.NewLine);
   });
  }
  void Run(bool configure) {
   if(child!=null&&!child.HasExited)return;
   string node=Path.Combine(home,"runtime","node.exe"),script=Path.Combine(home,"app","scripts","desktop.mjs");
   if(!File.Exists(node)||!File.Exists(script)){status.Text="Распакуйте Windows-архив целиком: отсутствуют файлы запуска.";return;}
   start.Enabled=false;setup.Enabled=false;open.Enabled=false;stop.Enabled=true;client=false;ready=false;status.Text="Открываем папку: "+workspace;
   child=new Process();child.StartInfo=new ProcessStartInfo(node,Quote(script)+" --workspace "+Quote(workspace)){WorkingDirectory=home,UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true,RedirectStandardInput=true,StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8};
   if(selfTest)child.StartInfo.EnvironmentVariables["NO_BROWSER"]="true";
   child.OutputDataReceived+=(s,e)=>Line(e.Data);child.ErrorDataReceived+=(s,e)=>Line(e.Data);child.EnableRaisingEvents=true;
   child.Exited+=(s,e)=>{child.WaitForExit();int code=child.ExitCode;OnUi(()=>{stop.Enabled=false;start.Enabled=true;setup.Enabled=true;if(client&&code==0||exitAfter){Close();return;}status.Text=code==0?"Конструктор остановлен":"Не удалось запустить. Подробности ниже.";if(selfTest){Environment.ExitCode=code!=0?code:ready?0:1;Close();}});};
   try{child.Start();child.BeginOutputReadLine();child.BeginErrorReadLine();}catch(Exception e){status.Text=e.Message;start.Enabled=true;setup.Enabled=true;if(selfTest){Environment.ExitCode=1;Close();}}
  }
  void Shutdown() { if(child==null||child.HasExited)return;stop.Enabled=false;status.Text="Завершаем запросы и сохраняем базу…";try{child.StandardInput.WriteLine("shutdown");child.StandardInput.Flush();}catch(Exception e){Line(e.Message);} }
 }
}
