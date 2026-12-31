#!/usr/bin/env bash
# Compiles the native half. Any C# 5+ compiler works; Mono's does it on Linux and Mac.
cd "$(dirname "$0")/.."
mcs -nologo -optimize+ -platform:anycpu -target:winexe -out:native/VigilBridge.exe \
  -r:System.Core -r:System.Data -r:System.Drawing -r:System.Web.Extensions -r:Microsoft.CSharp native/Bridge.cs
cat > native/VigilBridge.exe.config <<'X'
<?xml version="1.0"?><configuration><startup><supportedRuntime version="v4.0" sku=".NETFramework,Version=v4.7.2"/></startup></configuration>
X
