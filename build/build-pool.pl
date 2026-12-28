#!/usr/bin/perl
# build-pool.pl  ->  pool.js for the second round: pool2.txt minus weed.txt, the round 1 favourites, and every photos/<set>.tsv that has crops.
use strict; use warnings; use utf8; binmode STDOUT, ':utf8';
my @S = qw(winter spring summer autumn); my %hex = ('1259D6' => 0, '17944A' => 1, 'F78A0C' => 2, 'C8172B' => 3); my %idx = map { $S[$_] => $_ } 0 .. 3; my (@gen, @pho, %seen);
my %weed; open my $w, '<', 'data/weed.txt' or die; while (<$w>) { next if /^#/; $weed{$_} = 1 for split } close $w;
sub add { my ($list, $s, $id, $kind, $src, $crop, $orig) = @_; return if $seen{lc $id}++; -s $src or do { warn "missing $src\n"; return }; push @{ $list->[$s] }, { id => $id, kind => $kind, src => $src, crop => $crop, orig => $orig, s => $s } }
open my $p, '<', 'data/pool2.txt' or die; while (<$p>) { my ($id, $k, $n, $h) = split; add(\@gen, $hex{$h}, $id, $k, "pool/$id.webp") unless $weed{$id} } close $p;
if (open my $t, '<:utf8', 'photos/adams-crops.tsv') { my $head = <$t>; $head =~ s/\r?\n$//; my @c = split /\t/, $head; while (<$t>) { s/\r?\n$//; my %r; @r{@c} = split /\t/, $_, -1; add(\@pho, $idx{ $r{season} }, "photo_adams_$r{id}", 'photo', "photos/adams/$r{id}.jpg", [ map { 0 + $r{$_} } qw(crop_x crop_y crop_size) ], [ map { 0 + $r{$_} } qw(orig_w orig_h) ]) } } # before the round 1 favourites, so the new crops win
if (open my $r, '<', 'data/picks-round1.json') { local $/; my $j = <$r>; my ($yes) = $j =~ /"yes":\s*\{(.*?)\}/s; while ($yes =~ /"(\w+)":\s*\[(.*?)\]/gs) { my ($s, $l) = ($1, $2); while ($l =~ /"([^"]+)"/g) { my $id = $1; (my $k = $id) =~ s/_.*//; add($k eq 'photo' ? \@pho : \@gen, $idx{$s}, $id, $k, "pool/$id.webp") } } }
my %hold = map { $_ => 1 } @ARGV; # build-pool.pl masters places  ->  leaves those photo sets out
my @any; for my $f (sort glob 'photos/*.tsv') { my ($set) = $f =~ m{([^/]+)\.tsv$}; next if $hold{$set} || $set eq 'adams-crops'; open my $t, '<:utf8', $f or die; my $head = <$t>; $head =~ s/\r?\n$//; my @c = split /\t/, $head; next unless grep { $_ eq 'crop_size' } @c;
  while (<$t>) { s/\r?\n$//; my %r; @r{@c} = split /\t/, $_, -1; next if $weed{"photo_${set}_$r{id}"}; my $e = [ "photo_${set}_$r{id}", 'photo', "photos/$set/$r{id}.jpg", [ map { 0 + $r{$_} } qw(crop_x crop_y crop_size) ], [ map { 0 + $r{$_} } qw(orig_w orig_h) ] ]; exists $idx{ $r{season} } ? add(\@pho, $idx{ $r{season} }, @$e) : push @any, $e } }
my $seed = 2027; sub rnd { $seed = $seed * 48271 % 2147483647; $seed / 2147483647 } sub mix { my @l = @_; for (my $i = $#l; $i > 0; $i--) { my $j = int(rnd() * ($i + 1)); @l[ $i, $j ] = @l[ $j, $i ] } @l }
my %was; if (open my $q, '<', 'data/pool.js') { while (<$q>) { $was{$1} = $idx{$2} if /"id":"([^"]+)","season":"(\w+)"/ } } # a photo that is already in the review keeps its season
add(\@pho, $was{ $_->[0] }, @$_) for grep { exists $was{ $_->[0] } } @any; @any = grep { !exists $was{ $_->[0] } } @any;
for my $e (mix(@any)) { my ($s) = sort { @{ $pho[$a] || [] } <=> @{ $pho[$b] || [] } || $a <=> $b } 0 .. 3; add(\@pho, $s, @$e) } # photos for any season even the seasons out
open my $o, '>:utf8', 'data/pool.js.new' or die; print $o "const NEED = {\"winter\":89,\"spring\":93,\"summer\":93,\"autumn\":90};\nconst POOL = [\n";
for my $s (0 .. 3) { my @g = mix(@{ $gen[$s] || [] }); my @f = mix(@{ $pho[$s] || [] }); my (@out, @last); while (@g) { my ($j) = grep { my $k = $g[$_]{kind}; !grep { $_ eq $k } @last } 0 .. $#g; $j //= 0; my ($x) = splice @g, $j, 1; push @out, $x; push @last, $x->{kind}; shift @last if @last > 24 }
  my $n = @out + @f; my $k = 0; my @all; for my $i (0 .. $n - 1) { if (@f && $k * $n <= $i * (@{ $pho[$s] })) { push @all, shift @f; $k++ } else { push @all, shift @out } } @all = grep { defined } @all, @out, @f;
  print $o '{"id":"' . $_->{id} . '","season":"' . $S[$s] . '","kind":"' . $_->{kind} . '","src":"' . $_->{src} . '"' . ($_->{crop} ? ',"crop":[' . join(',', @{ $_->{crop} }) . '],"orig":[' . join(',', @{ $_->{orig} }) . ']' : '') . "},\n" for @all; printf "%s: %d pictures, %d of them photos\n", $S[$s], scalar @all, scalar grep { $_->{kind} eq 'photo' } @all }
print $o "];\n"; close $o; rename 'data/pool.js.new', 'data/pool.js' or die;
