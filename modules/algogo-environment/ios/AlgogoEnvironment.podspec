Pod::Spec.new do |s|
  s.name           = 'AlgogoEnvironment'
  s.version        = '1.0.0'
  s.summary        = 'Tells Algogo whether it was installed from TestFlight'
  s.description    = 'Reports whether the running install came from TestFlight (App Store sandbox) or the App Store.'
  s.license        = 'MIT'
  s.author         = 'Algogo'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'StoreKit'

  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,mm,swift}'
end
