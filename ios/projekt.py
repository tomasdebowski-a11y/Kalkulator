#!/usr/bin/env python3
"""Vytvoří projekt pro Xcode. Spouštět jen při změně složení projektu: python3 ios/projekt.py"""
import os
D = os.path.dirname(os.path.abspath(__file__))
n = iter(range(1, 999)); I = lambda: 'B0105' + format(next(n), '019X')
k = {x: I() for x in '''projekt hlavni produkty app testy app_p test_p src tst cfgP cfgA cfgT pD pR aD aR tD tR
 aS aF aZ tS tF tZ dep proxy zdroje'''.split()}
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
a(f'{k["src"]} = {{isa = PBXFileSystemSynchronizedRootGroup; exceptions = ({exc}, ); path = Kalkulator; sourceTree = "<group>"; }};')
a(f'{k["tst"]} = {{isa = PBXFileSystemSynchronizedRootGroup; path = KalkulatorTests; sourceTree = "<group>"; }};')
a(f'{k["hlavni"]} = {{isa = PBXGroup; children = ({k["src"]}, {k["tst"]}, {k["zdroje"]}, {k["produkty"]}, ); sourceTree = "<group>"; }};')
a(f'{k["zdroje"]} = {{isa = PBXGroup; children = ({", ".join(r for r, _ in fr.values())}, {vz[0]}, ); name = "Webova verze"; sourceTree = "<group>"; }};')
a(f'{k["produkty"]} = {{isa = PBXGroup; children = ({k["app_p"]}, {k["test_p"]}, ); name = Products; sourceTree = "<group>"; }};')
for s, f, z, res in (('aS', 'aF', 'aZ', [b for _, b in fr.values()]), ('tS', 'tF', 'tZ', [vz[1]])):
    a(f'{k[s]} = {{isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; }};')
    a(f'{k[f]} = {{isa = PBXFrameworksBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; }};')
    a(f'{k[z]} = {{isa = PBXResourcesBuildPhase; buildActionMask = 2147483647; files = ({", ".join(res)}, ); runOnlyForDeploymentPostprocessing = 0; }};')
a(f'{k["app"]} = {{isa = PBXNativeTarget; buildConfigurationList = {k["cfgA"]}; buildPhases = ({k["aS"]}, {k["aF"]}, {k["aZ"]}, ); buildRules = (); dependencies = (); fileSystemSynchronizedGroups = ({k["src"]}, ); name = Kalkulator; productName = Kalkulator; productReference = {k["app_p"]}; productType = "com.apple.product-type.application"; }};')
a(f'{k["proxy"]} = {{isa = PBXContainerItemProxy; containerPortal = {k["projekt"]}; proxyType = 1; remoteGlobalIDString = {k["app"]}; remoteInfo = Kalkulator; }};')
a(f'{k["dep"]} = {{isa = PBXTargetDependency; target = {k["app"]}; targetProxy = {k["proxy"]}; }};')
a(f'{k["testy"]} = {{isa = PBXNativeTarget; buildConfigurationList = {k["cfgT"]}; buildPhases = ({k["tS"]}, {k["tF"]}, {k["tZ"]}, ); buildRules = (); dependencies = ({k["dep"]}, ); fileSystemSynchronizedGroups = ({k["tst"]}, ); name = KalkulatorTests; productName = KalkulatorTests; productReference = {k["test_p"]}; productType = "com.apple.product-type.bundle.unit-test"; }};')
a(f'{k["projekt"]} = {{isa = PBXProject; attributes = {{BuildIndependentTargetsInParallel = 1; LastUpgradeCheck = 2700; TargetAttributes = {{{k["testy"]} = {{TestTargetID = {k["app"]}; }}; }}; }}; buildConfigurationList = {k["cfgP"]}; developmentRegion = cs; hasScannedForEncodings = 0; knownRegions = (cs, Base, ); mainGroup = {k["hlavni"]}; preferredProjectObjectVersion = 77; productRefGroup = {k["produkty"]}; projectDirPath = ""; projectRoot = ""; targets = ({k["app"]}, {k["testy"]}, ); }};')
def cfg(i, name, s):
    a(f'{i} = {{isa = XCBuildConfiguration; buildSettings = {{' + ' '.join(f'{x} = {y};' for x, y in s.items()) + f' }}; name = {name}; }};')
P = dict(ALWAYS_SEARCH_USER_PATHS='NO', CLANG_ENABLE_MODULES='YES', SDKROOT='iphoneos', IPHONEOS_DEPLOYMENT_TARGET='17.0', SWIFT_VERSION='5.0', ENABLE_USER_SCRIPT_SANDBOXING='YES', GENERATE_INFOPLIST_FILE='YES', MARKETING_VERSION='0.1', CURRENT_PROJECT_VERSION='1', TARGETED_DEVICE_FAMILY='1', CODE_SIGN_STYLE='Automatic')
cfg(k['pD'], 'Debug', dict(P, ONLY_ACTIVE_ARCH='YES', ENABLE_TESTABILITY='YES', SWIFT_OPTIMIZATION_LEVEL='"-Onone"', SWIFT_ACTIVE_COMPILATION_CONDITIONS='DEBUG', GCC_OPTIMIZATION_LEVEL='0', DEBUG_INFORMATION_FORMAT='dwarf'))
cfg(k['pR'], 'Release', dict(P, SWIFT_COMPILATION_MODE='wholemodule', VALIDATE_PRODUCT='YES', DEBUG_INFORMATION_FORMAT='"dwarf-with-dsym"'))
A = dict(PRODUCT_BUNDLE_IDENTIFIER='cz.debowski.kalkulator', PRODUCT_NAME='"$(TARGET_NAME)"', ASSETCATALOG_COMPILER_APPICON_NAME='AppIcon', INFOPLIST_FILE='Kalkulator/Info.plist', INFOPLIST_KEY_CFBundleDisplayName='"Bolus test"', INFOPLIST_KEY_UISupportedInterfaceOrientations='UIInterfaceOrientationPortrait', INFOPLIST_KEY_ITSAppUsesNonExemptEncryption='NO', INFOPLIST_KEY_UIApplicationSceneManifest_Generation='YES', LD_RUNPATH_SEARCH_PATHS='"$(inherited) @executable_path/Frameworks"')
cfg(k['aD'], 'Debug', A); cfg(k['aR'], 'Release', A)
T = dict(PRODUCT_BUNDLE_IDENTIFIER='cz.debowski.kalkulator.testy', PRODUCT_NAME='"$(TARGET_NAME)"', BUNDLE_LOADER='"$(TEST_HOST)"', TEST_HOST='"$(BUILT_PRODUCTS_DIR)/Kalkulator.app/$(BUNDLE_EXECUTABLE_FOLDER_PATH)/Kalkulator"')
cfg(k['tD'], 'Debug', T); cfg(k['tR'], 'Release', T)
for c, x, y in (('cfgP', 'pD', 'pR'), ('cfgA', 'aD', 'aR'), ('cfgT', 'tD', 'tR')):
    a(f'{k[c]} = {{isa = XCConfigurationList; buildConfigurations = ({k[x]}, {k[y]}, ); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; }};')
a(f'}}; rootObject = {k["projekt"]}; }}')
os.makedirs(D + '/Kalkulator.xcodeproj/xcshareddata/xcschemes', exist_ok=True)
open(D + '/Kalkulator.xcodeproj/project.pbxproj', 'w').write('\n'.join(o) + '\n')
ref = lambda i, p, b: f'<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="{k[i]}" BuildableName="{p}" BlueprintName="{b}" ReferencedContainer="container:Kalkulator.xcodeproj"></BuildableReference>'
app, tst = ref('app', 'Kalkulator.app', 'Kalkulator'), ref('testy', 'KalkulatorTests.xctest', 'KalkulatorTests')
open(D + '/Kalkulator.xcodeproj/xcshareddata/xcschemes/Kalkulator.xcscheme', 'w').write(f'''<?xml version="1.0" encoding="UTF-8"?>
<Scheme LastUpgradeVersion="2700" version="1.7">
<BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES"><BuildActionEntries><BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="YES" buildForArchiving="YES" buildForAnalyzing="YES">{app}</BuildActionEntry></BuildActionEntries></BuildAction>
<TestAction buildConfiguration="Debug" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB" shouldUseLaunchSchemeArgsEnv="YES"><Testables><TestableReference skipped="NO">{tst}</TestableReference></Testables></TestAction>
<LaunchAction buildConfiguration="Release" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB" launchStyle="0" useCustomWorkingDirectory="NO" allowLocationSimulation="YES"><BuildableProductRunnable runnableDebuggingMode="0">{app}</BuildableProductRunnable></LaunchAction>
<ArchiveAction buildConfiguration="Release" revealArchiveInOrganizer="YES"></ArchiveAction>
</Scheme>
''')
