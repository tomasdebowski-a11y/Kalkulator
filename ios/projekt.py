#!/usr/bin/env python3
"""Vytvoří projekt pro Xcode. Spouštět jen při změně složení projektu: python3 ios/projekt.py"""
import os
D = os.path.dirname(os.path.abspath(__file__))
n = iter(range(1, 999)); I = lambda: 'B0105' + format(next(n), '019X')
k = {x: I() for x in '''projekt hlavni produkty app testy app_p test_p src tst cfgP cfgA cfgT pD pR aD aR tD tR
 aS aF aZ tS tF tZ dep proxy zdroje wid wid_p wsrc spol wS wF wZ wD wR cfgW depW proxyW emb embF conf ui ui_p usrc uS uF uZ uD uR cfgU depU proxyU'''.split()}
web = [('index.html', 'text.html'), ('navod.html', 'text.html'), ('navod.pdf', 'image.pdf'), ('apple-touch-icon.png', 'image.png'), ('navod', 'folder')]
fr = {f: (I(), I()) for f, _ in web}; vz = (I(), I())
o = ["// !$*UTF8*$!", "{", "archiveVersion = 1; classes = {}; objectVersion = 77; objects = {"]
a = o.append
for f, t in web:
    r, b = fr[f]
    a(f'{r} = {{isa = PBXFileReference; lastKnownFileType = {t}; name = "{f}"; path = "../{f}"; sourceTree = SOURCE_ROOT; }};')
    a(f'{b} = {{isa = PBXBuildFile; fileRef = {r}; }};')
a(f'{vz[0]} = {{isa = PBXFileReference; lastKnownFileType = text.json; name = "vzor-davky.json"; path = "../testy/vzor-davky.json"; sourceTree = SOURCE_ROOT; }};')
a(f'{vz[1]} = {{isa = PBXBuildFile; fileRef = {vz[0]}; }};')
a(f'{k["app_p"]} = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = Kalkulator.app; sourceTree = BUILT_PRODUCTS_DIR; }};')
a(f'{k["test_p"]} = {{isa = PBXFileReference; explicitFileType = wrapper.cfbundle; includeInIndex = 0; path = KalkulatorTests.xctest; sourceTree = BUILT_PRODUCTS_DIR; }};')
exc = I()
a(f'{exc} = {{isa = PBXFileSystemSynchronizedBuildFileExceptionSet; membershipExceptions = (Info.plist, ); target = {k["app"]}; }};')
excW = I()
a(f'{excW} = {{isa = PBXFileSystemSynchronizedBuildFileExceptionSet; membershipExceptions = (Info.plist, ); target = {k["wid"]}; }};')
a(f'{k["wsrc"]} = {{isa = PBXFileSystemSynchronizedRootGroup; exceptions = ({excW}, ); path = KalkulatorWidget; sourceTree = "<group>"; }};')
a(f'{k["spol"]} = {{isa = PBXFileSystemSynchronizedRootGroup; path = Spolecne; sourceTree = "<group>"; }};')
a(f'{k["conf"]} = {{isa = PBXFileReference; lastKnownFileType = text.xcconfig; path = Nastaveni.xcconfig; sourceTree = "<group>"; }};')
a(f'{k["wid_p"]} = {{isa = PBXFileReference; explicitFileType = "wrapper.app-extension"; includeInIndex = 0; path = KalkulatorWidget.appex; sourceTree = BUILT_PRODUCTS_DIR; }};')
a(f'{k["embF"]} = {{isa = PBXBuildFile; fileRef = {k["wid_p"]}; settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};')
a(f'{k["emb"]} = {{isa = PBXCopyFilesBuildPhase; buildActionMask = 2147483647; dstPath = ""; dstSubfolderSpec = 13; files = ({k["embF"]}, ); name = "Embed Foundation Extensions"; runOnlyForDeploymentPostprocessing = 0; }};')
a(f'{k["src"]} = {{isa = PBXFileSystemSynchronizedRootGroup; exceptions = ({exc}, ); path = Kalkulator; sourceTree = "<group>"; }};')
a(f'{k["tst"]} = {{isa = PBXFileSystemSynchronizedRootGroup; path = KalkulatorTests; sourceTree = "<group>"; }};')
a(f'{k["usrc"]} = {{isa = PBXFileSystemSynchronizedRootGroup; path = KalkulatorUITests; sourceTree = "<group>"; }};')
a(f'{k["ui_p"]} = {{isa = PBXFileReference; explicitFileType = wrapper.cfbundle; includeInIndex = 0; path = KalkulatorUITests.xctest; sourceTree = BUILT_PRODUCTS_DIR; }};')
a(f'{k["hlavni"]} = {{isa = PBXGroup; children = ({k["conf"]}, {k["src"]}, {k["wsrc"]}, {k["spol"]}, {k["tst"]}, {k["usrc"]}, {k["zdroje"]}, {k["produkty"]}, ); sourceTree = "<group>"; }};')
a(f'{k["zdroje"]} = {{isa = PBXGroup; children = ({", ".join(r for r, _ in fr.values())}, {vz[0]}, ); name = "Webova verze"; sourceTree = "<group>"; }};')
a(f'{k["produkty"]} = {{isa = PBXGroup; children = ({k["app_p"]}, {k["wid_p"]}, {k["test_p"]}, {k["ui_p"]}, ); name = Products; sourceTree = "<group>"; }};')
for s, f, z, res in (('aS', 'aF', 'aZ', [b for _, b in fr.values()]), ('tS', 'tF', 'tZ', [vz[1]]), ('wS', 'wF', 'wZ', []), ('uS', 'uF', 'uZ', [])):
    a(f'{k[s]} = {{isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; }};')
    a(f'{k[f]} = {{isa = PBXFrameworksBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; }};')
    a(f'{k[z]} = {{isa = PBXResourcesBuildPhase; buildActionMask = 2147483647; files = ({"".join(x + ", " for x in res)}); runOnlyForDeploymentPostprocessing = 0; }};')
a(f'{k["app"]} = {{isa = PBXNativeTarget; buildConfigurationList = {k["cfgA"]}; buildPhases = ({k["aS"]}, {k["aF"]}, {k["aZ"]}, {k["emb"]}, ); buildRules = (); dependencies = ({k["depW"]}, ); fileSystemSynchronizedGroups = ({k["src"]}, {k["spol"]}, ); name = Kalkulator; productName = Kalkulator; productReference = {k["app_p"]}; productType = "com.apple.product-type.application"; }};')
a(f'{k["wid"]} = {{isa = PBXNativeTarget; buildConfigurationList = {k["cfgW"]}; buildPhases = ({k["wS"]}, {k["wF"]}, {k["wZ"]}, ); buildRules = (); dependencies = (); fileSystemSynchronizedGroups = ({k["wsrc"]}, {k["spol"]}, ); name = KalkulatorWidget; productName = KalkulatorWidget; productReference = {k["wid_p"]}; productType = "com.apple.product-type.app-extension"; }};')
a(f'{k["proxyW"]} = {{isa = PBXContainerItemProxy; containerPortal = {k["projekt"]}; proxyType = 1; remoteGlobalIDString = {k["wid"]}; remoteInfo = KalkulatorWidget; }};')
a(f'{k["depW"]} = {{isa = PBXTargetDependency; target = {k["wid"]}; targetProxy = {k["proxyW"]}; }};')
a(f'{k["proxy"]} = {{isa = PBXContainerItemProxy; containerPortal = {k["projekt"]}; proxyType = 1; remoteGlobalIDString = {k["app"]}; remoteInfo = Kalkulator; }};')
a(f'{k["dep"]} = {{isa = PBXTargetDependency; target = {k["app"]}; targetProxy = {k["proxy"]}; }};')
a(f'{k["testy"]} = {{isa = PBXNativeTarget; buildConfigurationList = {k["cfgT"]}; buildPhases = ({k["tS"]}, {k["tF"]}, {k["tZ"]}, ); buildRules = (); dependencies = ({k["dep"]}, ); fileSystemSynchronizedGroups = ({k["tst"]}, ); name = KalkulatorTests; productName = KalkulatorTests; productReference = {k["test_p"]}; productType = "com.apple.product-type.bundle.unit-test"; }};')
a(f'{k["proxyU"]} = {{isa = PBXContainerItemProxy; containerPortal = {k["projekt"]}; proxyType = 1; remoteGlobalIDString = {k["app"]}; remoteInfo = Kalkulator; }};')
a(f'{k["depU"]} = {{isa = PBXTargetDependency; target = {k["app"]}; targetProxy = {k["proxyU"]}; }};')
a(f'{k["ui"]} = {{isa = PBXNativeTarget; buildConfigurationList = {k["cfgU"]}; buildPhases = ({k["uS"]}, {k["uF"]}, {k["uZ"]}, ); buildRules = (); dependencies = ({k["depU"]}, ); fileSystemSynchronizedGroups = ({k["usrc"]}, ); name = KalkulatorUITests; productName = KalkulatorUITests; productReference = {k["ui_p"]}; productType = "com.apple.product-type.bundle.ui-testing"; }};')
a(f'{k["projekt"]} = {{isa = PBXProject; attributes = {{BuildIndependentTargetsInParallel = 1; LastUpgradeCheck = 2700; TargetAttributes = {{{k["testy"]} = {{TestTargetID = {k["app"]}; }}; {k["ui"]} = {{TestTargetID = {k["app"]}; }}; }}; }}; buildConfigurationList = {k["cfgP"]}; developmentRegion = cs; hasScannedForEncodings = 0; knownRegions = (cs, Base, ); mainGroup = {k["hlavni"]}; preferredProjectObjectVersion = 77; productRefGroup = {k["produkty"]}; projectDirPath = ""; projectRoot = ""; targets = ({k["app"]}, {k["wid"]}, {k["testy"]}, {k["ui"]}, ); }};')
def cfg(i, name, s, zaklad=''):
    a(f'{i} = {{isa = XCBuildConfiguration; {zaklad}buildSettings = {{' + ' '.join(f'{x} = {y};' for x, y in s.items()) + f' }}; name = {name}; }};')
ZN = f'baseConfigurationReference = {k["conf"]}; '
P = dict(ALWAYS_SEARCH_USER_PATHS='NO', CLANG_ENABLE_MODULES='YES', SDKROOT='iphoneos', IPHONEOS_DEPLOYMENT_TARGET='17.0', SWIFT_VERSION='5.0', ENABLE_USER_SCRIPT_SANDBOXING='YES', GENERATE_INFOPLIST_FILE='YES', CURRENT_PROJECT_VERSION='1', TARGETED_DEVICE_FAMILY='1', CODE_SIGN_STYLE='Automatic')
cfg(k['pD'], 'Debug', dict(P, ONLY_ACTIVE_ARCH='YES', ENABLE_TESTABILITY='YES', SWIFT_OPTIMIZATION_LEVEL='"-Onone"', SWIFT_ACTIVE_COMPILATION_CONDITIONS='DEBUG', GCC_OPTIMIZATION_LEVEL='0', DEBUG_INFORMATION_FORMAT='dwarf'), ZN)
cfg(k['pR'], 'Release', dict(P, SWIFT_COMPILATION_MODE='wholemodule', VALIDATE_PRODUCT='YES', DEBUG_INFORMATION_FORMAT='"dwarf-with-dsym"'), ZN)
A = dict(CODE_SIGN_ENTITLEMENTS='Kalkulator/Kalkulator.entitlements', PRODUCT_NAME='"$(TARGET_NAME)"', ASSETCATALOG_COMPILER_APPICON_NAME='AppIcon', INFOPLIST_FILE='Kalkulator/Info.plist', INFOPLIST_KEY_CFBundleDisplayName='"$(NAZEV)"', INFOPLIST_KEY_UISupportedInterfaceOrientations='UIInterfaceOrientationPortrait', INFOPLIST_KEY_ITSAppUsesNonExemptEncryption='NO', INFOPLIST_KEY_UIApplicationSceneManifest_Generation='YES', LD_RUNPATH_SEARCH_PATHS='"$(inherited) @executable_path/Frameworks"')
cfg(k['aD'], 'Debug', A); cfg(k['aR'], 'Release', A)
W = dict(PRODUCT_BUNDLE_IDENTIFIER='"$(APP_ID).widget"', CODE_SIGN_ENTITLEMENTS='KalkulatorWidget/KalkulatorWidget.entitlements', PRODUCT_NAME='"$(TARGET_NAME)"', INFOPLIST_FILE='KalkulatorWidget/Info.plist', INFOPLIST_KEY_CFBundleDisplayName='"$(NAZEV)"', SKIP_INSTALL='YES', APPLICATION_EXTENSION_API_ONLY='YES', LD_RUNPATH_SEARCH_PATHS='"$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks"')
cfg(k['wD'], 'Debug', W); cfg(k['wR'], 'Release', W)
T = dict(PRODUCT_BUNDLE_IDENTIFIER='"$(APP_ID).testy"', PRODUCT_NAME='"$(TARGET_NAME)"', BUNDLE_LOADER='"$(TEST_HOST)"', TEST_HOST='"$(BUILT_PRODUCTS_DIR)/Kalkulator.app/$(BUNDLE_EXECUTABLE_FOLDER_PATH)/Kalkulator"')
cfg(k['tD'], 'Debug', T); cfg(k['tR'], 'Release', T)
U = dict(PRODUCT_BUNDLE_IDENTIFIER='"$(APP_ID).uitesty"', PRODUCT_NAME='"$(TARGET_NAME)"', TEST_TARGET_NAME='Kalkulator')
cfg(k['uD'], 'Debug', U); cfg(k['uR'], 'Release', U)
for c, x, y in (('cfgP', 'pD', 'pR'), ('cfgA', 'aD', 'aR'), ('cfgT', 'tD', 'tR'), ('cfgW', 'wD', 'wR'), ('cfgU', 'uD', 'uR')):
    a(f'{k[c]} = {{isa = XCConfigurationList; buildConfigurations = ({k[x]}, {k[y]}, ); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; }};')
a(f'}}; rootObject = {k["projekt"]}; }}')
os.makedirs(D + '/Kalkulator.xcodeproj/xcshareddata/xcschemes', exist_ok=True)
open(D + '/Kalkulator.xcodeproj/project.pbxproj', 'w').write('\n'.join(o) + '\n')
ref = lambda i, p, b: f'<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="{k[i]}" BuildableName="{p}" BlueprintName="{b}" ReferencedContainer="container:Kalkulator.xcodeproj"></BuildableReference>'
app, tst, uit = ref('app', 'Kalkulator.app', 'Kalkulator'), ref('testy', 'KalkulatorTests.xctest', 'KalkulatorTests'), ref('ui', 'KalkulatorUITests.xctest', 'KalkulatorUITests')
open(D + '/Kalkulator.xcodeproj/xcshareddata/xcschemes/Kalkulator.xcscheme', 'w').write(f'''<?xml version="1.0" encoding="UTF-8"?>
<Scheme LastUpgradeVersion="2700" version="1.7">
<BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES"><BuildActionEntries><BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="YES" buildForArchiving="YES" buildForAnalyzing="YES">{app}</BuildActionEntry></BuildActionEntries></BuildAction>
<TestAction buildConfiguration="Debug" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB" shouldUseLaunchSchemeArgsEnv="YES"><Testables><TestableReference skipped="NO">{tst}</TestableReference><TestableReference skipped="NO">{uit}</TestableReference></Testables></TestAction>
<LaunchAction buildConfiguration="Release" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB" launchStyle="0" useCustomWorkingDirectory="NO" allowLocationSimulation="YES"><BuildableProductRunnable runnableDebuggingMode="0">{app}</BuildableProductRunnable></LaunchAction>
<ArchiveAction buildConfiguration="Release" revealArchiveInOrganizer="YES"></ArchiveAction>
</Scheme>
''')
