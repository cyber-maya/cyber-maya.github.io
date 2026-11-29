# frozen_string_literal: true

source "https://rubygems.org"

# Plain Jekyll: every layout, style and script lives in this repository.
gem "jekyll", "~> 4.3"

group :test do
  gem "html-proofer", "~> 5.0"
end

platforms :windows, :jruby do
  gem "tzinfo", ">= 1", "< 3"
  gem "tzinfo-data"
end

gem "wdm", "~> 0.2.0", platforms: [:windows]
