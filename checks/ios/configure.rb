# Add the UI test bundle to a freshly generated Expo project after pod install.
# Only the separate test scheme includes it. Release builds need no Metro server.
require 'xcodeproj'

Dir.chdir(File.expand_path('../../ios', __dir__)) do
  project = Xcodeproj::Project.open('Spy.xcodeproj')
  app = project.targets.find { |target| target.name == 'Spy' }
  raise 'Missing Spy app target' unless app

  name = 'SpyUITests'
  tests = project.targets.find { |target| target.name == name }
  unless tests
    tests = project.new_target(:ui_test_bundle, name, :ios, '16.4')
    tests.add_dependency(app)
    file = project.main_group.new_file('../checks/ios/SpyUITests.swift')
    tests.source_build_phase.add_file_reference(file)
  end
  tests.build_configurations.each do |config|
    config.build_settings.merge!(
      'PRODUCT_NAME' => '$(TARGET_NAME)',
      'PRODUCT_BUNDLE_IDENTIFIER' => 'com.hackclub.spy.uitests',
      'TEST_TARGET_NAME' => app.name,
      'GENERATE_INFOPLIST_FILE' => 'YES',
      'LD_RUNPATH_SEARCH_PATHS' => ['$(inherited)', '@executable_path/Frameworks', '@loader_path/Frameworks'],
      'SWIFT_VERSION' => '5.0',
      'TARGETED_DEVICE_FAMILY' => '1,2'
    )
  end
  project.save
  scheme = Xcodeproj::XCScheme.new
  scheme.configure_with_targets(app, tests)
  scheme.test_action.build_configuration = 'Release'
  scheme.save_as(project.path, name)
end
