#!/usr/bin/perl
# pool.pl  ->  the list of candidate pictures: every day of each season plus spares, as "id scene seed colour"
# A seed is a picture. The same scene and seed always give the same image at any size.
# (sundial and gyroid were retired, but keep their places in the list so that later seeds do not shift)
use strict; use warnings;
my %hex = (winter => '1259D6', spring => '17944A', summer => 'F78A0C', autumn => 'C8172B'); my $s = 0;
my @wide = qw(fold reeded lens spiral knot crystal delta ripples slitScan melt peaks moonrise lake trails aurora bolt discs shards tiny rows engrave topo papercut ridgelines weave door orbs slabs swell slot gyroid cathedral columns stairwell sundial orrery ringed galaxy chladni attractor pendulum ink silk agate ice caustics opart field);
my @third = qw(dial flow truchet moire julia turing phyllo fogsea comet phases globe nest iris treerings mercury veil);
my @narrow = qw(gates ring giantSun hours blackHole colonnade); # these change little from seed to seed: one per season
for my $n (qw(winter spring summer autumn)) { $s++; my @j; for my $v (1 .. 5) { my $i = 0; push @j, map { [$_, $s * 100000 + $v * 1000 + $i++] } @wide; push @j, map { [$_, $s * 100000 + $v * 1000 + 500 + $i++] } @third } push @j, map { [$narrow[$_], $s * 100000 + 9000 + $_] } 0 .. $#narrow; print "$_->[0]_$_->[1] $_->[0] $_->[1] $hex{$n}\n" for grep { $_->[0] !~ /^(sundial|gyroid)$/ } @j }
