#!/usr/bin/env perl
# scenes.txt + the photo lists -> credits.js: the small credit on the back of each leaf.
# A photo gets [title, photographer and year, camera or process when a record names it (credit-shots.txt)].
# A generated picture gets [what it is, the technique behind it], looked up by scene.
use strict; use warnings; use utf8; binmode STDOUT, ':utf8';
my (%scene, %photo);
open my $s, '<:utf8', 'data/scenes.txt' or die; while (<$s>) { s/\s+$//; my ($k, $t, $how) = split /\|/; next unless $how; s/'/’/g for $t, $how; $scene{$k} = [ $t, $how ]; }
my %shot; open my $c, '<:utf8', 'data/credit-shots.txt' or die; while (<$c>) { s/\s+$//; my ($k, $t) = split /\|/, $_, 2; $shot{$k} = $t if $t; }
sub maker { local $_ = shift;
  return 'Photographer unknown' if /^Unknown|^Anonymous|^American 19th/;
  s/\s*\((?:formerly|series)[^)]*\)//; s/^(.*) \(attributed\)$/Attributed to $1/; s/ISS crew member, NASA \(not named\)/NASA, space station crew/;
  s/^NPS, photographer not named/National Park Service/; s/^USGS, photographer not named/US Geological Survey/; s/USGS Bee Inventory and Monitoring Lab/USGS Bee Lab/;
  s/QUENTIN SCHWINN/Quentin Schwinn/; s/Johns Hopkins University Applied Physics Laboratory\/Southwest Research Institute/Johns Hopkins APL\/SwRI/; s/Univ(?:\.|ersity) of Arizona.*/University of Arizona/; s/GSFC\/Solar Dynamics Observatory/Solar Dynamics Observatory/;
  s/ ?\/ ?/\//g; s/Reverend //; s/Colonel Stuart Wortley|Col\. Henry Stuart Wortley/Henry Stuart Wortley/; s/Bisson frères/Bisson Frères/; s/El Lazar Lissitzky/El Lissitzky/; s/Pierre Jules Cesar/Jules/; s/Jules Cesar/Jules/; s/Dr\. //; s/'/’/g; $_ }
sub year { local $_ = shift; return '' if /^undated on/ || /^undated$/; return "c. $1" if /^undated \(about (\d+)\)/; return '' if /^undated/;
  s/^negative //; s/[,;] (?:re)?(?:printed|print|published|reworked).*//; s/^published //; s/^(?:about|around) /c. /; s/^in or before /by /; s/^December 1857—January 1858/1857–58/; s/^February 11, //; s/(\d)-(?=\d)/$1–/g; s/s-(?=\d)/s–/; s/(\d\d)(\d\d)–\1(\d\d)/$1$2–$3/; s/\s*\/\s*/–/; $_ }
sub title { local $_ = shift; my $full = $_; s/\s*\([^)]*\)//g; s{[][]}{}g; s{"}{}g; s/\s+/ /g; s/[.,;: ]+$//; $_ = $full unless length;
  while (length > 46 && s/[,;:.] [^,;:.]*$//) {} s/'(?=s\b|t\b)/’/g; $_ }
my %fix; if (open my $f, '<:utf8', 'data/credit-titles.txt') { while (<$f>) { s/\s+$//; my ($k, $t) = split /\|/, $_, 2; $fix{$k} = $t if $t; } }
for my $set (qw(space museums masters places adams-crops)) { open my $t, '<:utf8', "photos/$set.tsv" or die $set; my $h = <$t>; $h =~ s/\s+$//; my @c = split /\t/, $h; my $p = $set eq 'adams-crops' ? 'adams' : $set;
  while (<$t>) { s/\r?\n$//; my %r; @r{@c} = split /\t/, $_, -1; my $id = "photo_${p}_$r{id}"; my $y = year($r{year}); (my $w = $fix{$id} // title($r{title})) =~ s/'/’/g; $photo{$id} = [ $w, maker($r{maker}) . ($y ? ", $y" : '') ]; } }
$photo{photo_earthrise} = [ 'Earthrise, Apollo 8', 'William Anders, NASA, 1968' ]; $photo{photo_seth_spring} = [ 'Skies of a climb on the Town Wall', 'Index, Washington', 'Seth Williams' ]; $photo{photo_seth_summer} = [ 'Tahoma from the sound', 'Seth Williams' ]; $photo{photo_seth_autumn} = [ 'Smoke beyond Gem Lake', 'Snoqualmie Pass, Washington', 'Seth Williams' ]; $photo{photo_seth_winter} = [ 'Black Peak hidden by clouds and mist', 'Seth Williams' ];
for (keys %shot) { push @{ $photo{$_} }, $shot{$_} if $photo{$_} && @{ $photo{$_} } > 1; }
if (open my $f, '<:utf8', 'data/credit-fixed.txt') { while (<$f>) { s/\s+$//; next if /^#/; my ($k, @l) = split /\|/; next unless @l; if ($k =~ /^photo_/) { $photo{$k} = \@l } else { $scene{$k} = \@l } } }
my (@list, %seen); open my $p, '<:utf8', 'data/pool.js' or die; while (<$p>) { push @list, [ $1, $2 ] if /"id":"([^"]+)".*?"kind":"([^"]+)"/ }
my $bad = 0; for (@list) { my ($id, $k) = @$_; if ($k eq 'photo') { print "no credit: $id\n", $bad++ unless $photo{$id}; $seen{$id} = 1 } elsif (!$scene{$k}) { print "no line: $k\n" unless $seen{$k}++; $bad++ } }
my $q = sub { my $x = shift; $x =~ s/(["\\])/\\$1/g; qq("$x") };
open my $o, '>:utf8', 'data/credits.js' or die; print $o "// Made by build-credits.pl. Edit scenes.txt, credit-titles.txt or credit-fixed.txt instead.\nconst SCENE_CREDITS = {\n", join(",\n", map { '  ' . $q->($_) . ': [' . join(', ', map { $q->($_) } @{ $scene{$_} }) . ']' } sort keys %scene), "\n};\nconst PHOTO_CREDITS = {\n";
print $o join(",\n", map { '  ' . $q->($_) . ': [' . join(', ', map { $q->($_) } @{ $photo{$_} }) . ']' } sort grep { $seen{$_} || !/^photo_(space|museums|masters|places)_/ } keys %photo), "\n};\n";
print $o "// The lines to print for a picture, by its name in the pool.\nconst creditFor = id => PHOTO_CREDITS[id] || SCENE_CREDITS[id] || SCENE_CREDITS[id.split('_')[0]] || [];\n";
printf "%d pictures checked, %d without a credit; %d scenes, %d photos\n", scalar @list, $bad, scalar keys %scene, scalar grep { $seen{$_} } keys %photo;
