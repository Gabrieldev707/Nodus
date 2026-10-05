param([Parameter(Mandatory=$true)][string]$ExecutablePath,[Parameter(Mandatory=$true)][string]$IconPath)
$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path -LiteralPath $ExecutablePath).Path
$ico = (Resolve-Path -LiteralPath $IconPath).Path
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class NodusIconResource {
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr LoadLibraryEx(string p,IntPtr f,uint flags);
 [DllImport("kernel32.dll")] static extern bool FreeLibrary(IntPtr h);
 delegate bool NameProc(IntPtr m,IntPtr t,IntPtr n,IntPtr p);
 delegate bool LangProc(IntPtr m,IntPtr t,IntPtr n,ushort l,IntPtr p);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool EnumResourceNames(IntPtr m,IntPtr t,NameProc p,IntPtr x);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool EnumResourceLanguages(IntPtr m,IntPtr t,IntPtr n,LangProc p,IntPtr x);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr BeginUpdateResource(string p,bool delete);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool UpdateResource(IntPtr h,IntPtr t,IntPtr n,ushort l,byte[] b,uint s);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool EndUpdateResource(IntPtr h,bool discard);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr FindResourceEx(IntPtr m,IntPtr t,IntPtr n,ushort l);
 [DllImport("kernel32.dll")] static extern uint SizeofResource(IntPtr m,IntPtr r);
 [DllImport("kernel32.dll")] static extern IntPtr LoadResource(IntPtr m,IntPtr r);
 [DllImport("kernel32.dll")] static extern IntPtr LockResource(IntPtr r);
 static void Check(bool ok) { if(!ok)throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error()); }
 static byte[] Read(IntPtr m,int type,int id,ushort lang) {var r=FindResourceEx(m,(IntPtr)type,(IntPtr)id,lang);if(r==IntPtr.Zero)throw new Exception("Missing icon resource");var b=new byte[SizeofResource(m,r)];Marshal.Copy(LockResource(LoadResource(m,r)),b,0,b.Length);return b;}
 public static string Apply(string exe,string ico) {
  var input=File.ReadAllBytes(ico);var reader=new BinaryReader(new MemoryStream(input));
  if(reader.ReadUInt16()!=0||reader.ReadUInt16()!=1)throw new Exception("Invalid ICO header");int count=reader.ReadUInt16();if(count<1||count>32)throw new Exception("Invalid frame count");
  var frames=new List<byte[]>();var headers=new List<byte[]>();for(int i=0;i<count;i++){var h=reader.ReadBytes(16);uint len=BitConverter.ToUInt32(h,8),off=BitConverter.ToUInt32(h,12);if(off+len>input.Length)throw new Exception("ICO bounds");headers.Add(h);frames.Add(input.Skip((int)off).Take((int)len).ToArray());}
  var groups=new List<Tuple<int,ushort>>();int maxIcon=0;var module=LoadLibraryEx(exe,IntPtr.Zero,2);if(module==IntPtr.Zero)throw new Exception("Cannot inspect executable");
  try {EnumResourceNames(module,(IntPtr)3,(m,t,n,p)=>{if(n.ToInt64()>65535)throw new Exception("Named icons unsupported");maxIcon=Math.Max(maxIcon,n.ToInt32());return true;},IntPtr.Zero);
   Check(EnumResourceNames(module,(IntPtr)14,(m,t,n,p)=>{if(n.ToInt64()>65535)throw new Exception("Named icon groups unsupported");Check(EnumResourceLanguages(m,t,n,(mm,tt,nn,l,pp)=>{groups.Add(Tuple.Create(nn.ToInt32(),l));return true;},IntPtr.Zero));return true;},IntPtr.Zero));
  }finally{FreeLibrary(module);}if(groups.Count==0||maxIcon+count>65535)throw new Exception("No replaceable icon groups");
  byte[] group;using(var stream=new MemoryStream()){var w=new BinaryWriter(stream);w.Write((ushort)0);w.Write((ushort)1);w.Write((ushort)count);for(int i=0;i<count;i++){w.Write(headers[i],0,12);w.Write((ushort)(maxIcon+1+i));}group=stream.ToArray();}
  var update=BeginUpdateResource(exe,false);if(update==IntPtr.Zero)throw new Exception("Cannot open resource update");bool finished=false;
  try {foreach(var lang in groups.Select(g=>g.Item2).Distinct())for(int i=0;i<count;i++)Check(UpdateResource(update,(IntPtr)3,(IntPtr)(maxIcon+1+i),lang,frames[i],(uint)frames[i].Length));foreach(var g in groups)Check(UpdateResource(update,(IntPtr)14,(IntPtr)g.Item1,g.Item2,group,(uint)group.Length));Check(EndUpdateResource(update,false));finished=true;}finally{if(!finished)EndUpdateResource(update,true);}
  module=LoadLibraryEx(exe,IntPtr.Zero,2);if(module==IntPtr.Zero)throw new Exception("Cannot verify executable");try{foreach(var g in groups){if(!Read(module,14,g.Item1,g.Item2).SequenceEqual(group))throw new Exception("Group verification failed");for(int i=0;i<count;i++)if(!Read(module,3,maxIcon+1+i,g.Item2).SequenceEqual(frames[i]))throw new Exception("Frame verification failed");}}finally{FreeLibrary(module);}
  return "Verified approved icon: "+count+" frames in "+groups.Count+" executable icon groups; other resources retained.";
 }
}
'@
[NodusIconResource]::Apply($exe,$ico)
